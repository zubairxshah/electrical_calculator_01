import { describe, it, expect } from 'vitest'
import {
  actualTemperature, resistance, reactance, voltageDrop, losses, sizeNeutral, sizePE, table54_2, auxiliaryResults,
} from '@/lib/calculations/busbar/auxiliary'
import { makeArrangement, ratingFor } from '@/lib/calculations/busbar/ampacity'
import { defaultInput } from '@/lib/calculations/busbar/defaults'
import { METRIC_CATALOGUE } from '@/lib/standards/busbarData'
import type { BusbarInput } from '@/types/busbar'

const size = (id: string) => METRIC_CATALOGUE.find((s) => s.id === id)!
/** Quickstart Example D: Example A with 1 bar per phase + Example B fault data */
const exampleD = (patch: Partial<BusbarInput> = {}): BusbarInput => ({
  ...defaultInput('IEC'), designCurrent: 1600, finish: 'painted', enclosure: 'open', barsPerPhase: 1,
  faultCurrent: 50, faultDuration: 1, peakMethod: 'table', phaseSpacing: 100, runLength: 2, powerFactor: 0.85,
  systemVoltage: 400, ...patch,
})
const arr80 = makeArrangement(size('m-80x10'), 1)
const rating80 = (input = exampleD()) => ratingFor(arr80, input)

describe('actual temperature (FR-025)', () => {
  it('Example D: θ_op 68.33 °C, ΔT 33.33 K', () => {
    const t = actualTemperature(rating80(), exampleD())
    expect(t.thetaOp).toBeCloseTo(68.3333, 3)
    expect(t.deltaTActual).toBeCloseTo(33.3333, 3)
    expect(t.belowTable).toBe(false)
  })
  it('flags a lightly loaded bar below the table bound', () => {
    const t = actualTemperature(rating80(exampleD({ designCurrent: 500 })), exampleD({ designCurrent: 500 }))
    expect(t.belowTable).toBe(true)
    expect(t.thetaOp).toBe(50)
  })
})

describe('impedance', () => {
  it('Example D R_dc, R_ac/R_dc and R_ac', () => {
    const r = resistance(arr80, exampleD(), 68.3333333333)
    expect(r.rdc * 1e3).toBeCloseTo(0.025645, 6)
    expect(r.racRatio).toBeCloseTo((1590 / 1500) ** 2, 12)
    expect(r.rac * 1e3).toBeCloseTo(0.028815, 6)
  })
  it('DC: R_ac = R_dc', () => {
    expect(resistance(arr80, exampleD({ currentType: 'DC', phaseConfig: '1P' }), 70).racRatio).toBe(1)
  })
  it('Example D reactance 0.11528 mΩ/m; 1P uses GMD = a; DC = 0', () => {
    expect(reactance(arr80, exampleD()) * 1e3).toBeCloseTo(0.115281, 6)
    const x1p = reactance(arr80, exampleD({ phaseConfig: '1P' }))
    expect(x1p).toBeCloseTo(2 * Math.PI * 50 * 2e-7 * Math.log(0.1 / (0.2235 * 0.09)), 12)
    expect(reactance(arr80, exampleD({ currentType: 'DC', phaseConfig: '1P' }))).toBe(0)
  })
})

describe('voltage drop and losses', () => {
  const R = 0.02881462e-3
  const X = 0.11528096e-3
  it('Example D 3-phase: 0.4723 V (0.118 %)', () => {
    const v = voltageDrop(exampleD(), R, X)
    expect(v.voltageDropV).toBeCloseTo(0.47234, 4)
    expect(v.voltageDropPct).toBeCloseTo(0.11808, 4)
  })
  it('1P AC and DC formulas', () => {
    const sin = Math.sqrt(1 - 0.85 ** 2)
    expect(voltageDrop(exampleD({ phaseConfig: '1P' }), R, X).voltageDropV).toBeCloseTo(2 * 1600 * 2 * (R * 0.85 + X * sin), 12)
    expect(voltageDrop(exampleD({ currentType: 'DC', phaseConfig: '1P' }), R, 0).voltageDropV).toBeCloseTo(2 * 1600 * 2 * R, 12)
  })
  it('Example D losses: 73.77 W/m per phase, 442.6 W total', () => {
    const l = losses(exampleD(), R)
    expect(l.lossWPerM).toBeCloseTo(73.765, 2)
    expect(l.conductors).toBe(3)
    expect(l.lossTotalW).toBeCloseTo(442.59, 1)
  })
})

describe('neutral and PE (FR-014)', () => {
  it('100 % neutral = phase arrangement; none for 3P', () => {
    const n = sizeNeutral(exampleD(), rating80())!
    expect(n.current).toBe(1600)
    expect(n.rating!.arrangement.size.id).toBe('m-80x10')
    expect(sizeNeutral(exampleD({ phaseConfig: '3P' }), rating80())).toBeNull()
  })
  it('50 % and 200 % neutral are sized for Ib × pct', () => {
    const half = sizeNeutral(exampleD({ neutralPct: 50 }), rating80())!
    expect(half.current).toBe(800)
    expect(half.rating!.deratedRating).toBeGreaterThanOrEqual(800)
    expect(half.rating!.arrangement.totalAreaMm2).toBeLessThan(800)
    const dbl = sizeNeutral(exampleD({ neutralPct: 200 }), rating80())!
    expect(dbl.current).toBe(3200)
    expect(dbl.rating!.deratedRating).toBeGreaterThanOrEqual(3200)
  })
  it('Table 54.2 rule', () => {
    expect(table54_2(10)).toBe(10)
    expect(table54_2(25)).toBe(16)
    expect(table54_2(800)).toBe(400)
  })
  it('Example D PE: adiabatic 322.3 mm² < table 400 mm² → 40 × 10 (narrower than 80 × 5)', () => {
    const pe = sizePE(exampleD(), arr80)
    expect(pe.adiabaticMm2!).toBeCloseTo(322.33, 1)
    expect(pe.tableMm2).toBe(400)
    expect(pe.governedBy).toBe('table54.2')
    expect(pe.size!.id).toBe('m-40x10')
  })
  it('without fault data only the table rule applies', () => {
    const pe = sizePE(exampleD({ faultCurrent: null }), arr80)
    expect(pe.adiabaticMm2).toBeNull()
    expect(pe.sMinMm2).toBe(400)
  })
  it('large fault on a small bar: adiabatic governs', () => {
    const arr = makeArrangement(size('m-30x10'), 1)
    const pe = sizePE(exampleD({ faultCurrent: 100 }), arr)
    expect(pe.governedBy).toBe('adiabatic')
    expect(pe.size!.areaMm2).toBeGreaterThanOrEqual(pe.sMinMm2)
  })
})

describe('auxiliaryResults', () => {
  it('Example D aggregate', () => {
    const a = auxiliaryResults(exampleD(), rating80())
    expect(a.deltaTActual).toBeCloseTo(33.333, 2)
    expect(a.voltageDropPct).toBeCloseTo(0.1181, 3)
    expect(a.pe.size!.id).toBe('m-40x10')
    expect(a.density).toBeNull()
  })
})
