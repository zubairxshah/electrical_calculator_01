import { describe, it, expect } from 'vitest'
import {
  kappaFromXR, peakFactorFromTable, mFactor, adiabaticK, peakCurrentKA, thermalCheck, mechanicalCheck, shortCircuitCheck,
} from '@/lib/calculations/busbar/shortCircuit'
import { makeArrangement } from '@/lib/calculations/busbar/ampacity'
import { defaultInput } from '@/lib/calculations/busbar/defaults'
import { METRIC_CATALOGUE } from '@/lib/standards/busbarData'
import type { BusbarInput } from '@/types/busbar'

const size = (id: string) => METRIC_CATALOGUE.find((s) => s.id === id)!
const exampleB = (patch: Partial<BusbarInput> = {}): BusbarInput => ({
  ...defaultInput('IEC'), designCurrent: 1600, finish: 'painted', enclosure: 'open', barsPerPhase: 1,
  faultCurrent: 50, faultDuration: 1, peakMethod: 'table', phaseSpacing: 100, supportSpan: 500,
  beamType: 'continuous', plasticFactor: 1, yieldStrength: null, finalScTemp: 200, ...patch,
})

describe('peak current', () => {
  it('κ from X/R (IEC 60909-0)', () => {
    expect(kappaFromXR(10)).toBeCloseTo(1.02 + 0.98 * Math.exp(-0.3), 12)
    expect(kappaFromXR(10)).toBeCloseTo(1.746, 3)
  })
  it('IEC 61439-1 Table 7 boundaries', () => {
    expect(peakFactorFromTable(5)).toBe(1.5)
    expect(peakFactorFromTable(5.01)).toBe(1.7)
    expect(peakFactorFromTable(10)).toBe(1.7)
    expect(peakFactorFromTable(20)).toBe(2.0)
    expect(peakFactorFromTable(50)).toBe(2.1)
    expect(peakFactorFromTable(50.1)).toBe(2.2)
  })
  it('peakCurrentKA per method; DC has no AC peak unless a factor is given', () => {
    expect(peakCurrentKA(exampleB())).toEqual({ ipKA: 105, kappa: 2.1 / Math.SQRT2 })
    expect(peakCurrentKA(exampleB({ peakMethod: 'xr', xrRatio: 10 })).ipKA).toBeCloseTo(kappaFromXR(10) * Math.SQRT2 * 50, 9)
    expect(peakCurrentKA(exampleB({ peakMethod: 'factor', peakFactor: 2.2 })).ipKA).toBeCloseTo(110, 9)
    expect(peakCurrentKA(exampleB({ currentType: 'DC', phaseConfig: '1P' })).ipKA).toBe(50)
  })
})

describe('thermal withstand (IEC 60865-1 / IEC 60949)', () => {
  it('m factor for Example B = 0.0138167', () => {
    expect(mFactor(2.1 / Math.SQRT2, 50, 1)).toBeCloseTo(0.0138167, 6)
  })
  it('m = 0 when κ ≤ 1', () => {
    expect(mFactor(1, 50, 1)).toBe(0)
  })
  it('adiabatic k constants', () => {
    expect(adiabaticK('Cu', 90, 250)).toBeCloseTo(143.08, 2)
    expect(adiabaticK('Cu', 30, 250)).toBeCloseTo(175.83, 2)
    expect(adiabaticK('Al', 30, 250)).toBeCloseTo(116.22, 2)
    expect(adiabaticK('Cu', 70, 200)).toBeCloseTo(134.7545, 3)
  })
  it('Example B: I_th 50.344 kA, S_min 373.6 mm² < 800 → pass', () => {
    const t = thermalCheck(makeArrangement(size('m-80x10'), 1), exampleB(), 70)
    expect(t.ithKA).toBeCloseTo(50.3442, 3)
    expect(t.sMinMm2).toBeCloseTo(373.59, 1)
    expect(t.pass).toBe(true)
  })
  it('fails when the bar is smaller than S_min', () => {
    const t = thermalCheck(makeArrangement(size('m-30x10'), 1), exampleB(), 70)
    expect(t.pass).toBe(false)
  })
  it('DC: m = 0', () => {
    const t = thermalCheck(makeArrangement(size('m-80x10'), 1), exampleB({ currentType: 'DC', phaseConfig: '1P' }), 70)
    expect(t.m).toBe(0)
    expect(t.ithKA).toBe(50)
  })
})

describe('mechanical withstand (IEC 60865-1)', () => {
  it('Example B 1 × 80 × 10: F′ 19 095.9 N/m, σ 326.7 > 250 → fail, l_max 437.4 mm', () => {
    const m = mechanicalCheck(makeArrangement(size('m-80x10'), 1), exampleB())
    expect(m.forcePerM).toBeCloseTo(19095.9, 1)
    expect(m.zMm3).toBeCloseTo(1333.33, 2)
    expect(m.stress).toBeCloseTo(326.7, 1)
    expect(m.permissibleStress).toBe(250)
    expect(m.pass).toBe(false)
    expect(m.maxSpanMm).toBeCloseTo(437.4, 1)
  })
  it('1 × 120 × 10 passes at 500 mm (σ 217.8)', () => {
    const m = mechanicalCheck(makeArrangement(size('m-120x10'), 1), exampleB())
    expect(m.stress).toBeCloseTo(217.8, 1)
    expect(m.pass).toBe(true)
  })
  const druseidt = (id: string, ipKA: number) =>
    mechanicalCheck(makeArrangement(size(id), 1), exampleB({
      peakMethod: 'factor', peakFactor: 2, faultCurrent: ipKA / 2, yieldStrength: 300,
    })).maxSpanMm
  it('reproduces the Druseidt support-distance table (Rp0.2 300, q 1, β 0.73, a 100 mm)', () => {
    expect(druseidt('m-40x10', 42)).toBeCloseTo(847.0, 0) // table 850 (−0.4 %)
    expect(druseidt('m-100x10', 84)).toBeCloseTo(669.6, 0) // table 670
    expect(druseidt('m-60x10', 63)).toBeCloseTo(691.5, 0) // table 690
  })
  it('multi-bar Z = n·w·t²/6 (no spacer credit)', () => {
    const m = mechanicalCheck(makeArrangement(size('m-100x10'), 2), exampleB())
    expect(m.zMm3).toBeCloseTo(2 * 100 * 100 / 6, 9)
  })
  it('1P / DC force has no √3/2 factor', () => {
    const three = mechanicalCheck(makeArrangement(size('m-80x10'), 1), exampleB())
    const one = mechanicalCheck(makeArrangement(size('m-80x10'), 1), exampleB({ phaseConfig: '1P' }))
    expect(one.forcePerM / three.forcePerM).toBeCloseTo(2 / Math.sqrt(3), 12)
  })
  it('β = 1 (simple span) and q = 1.5 (plastic)', () => {
    const base = mechanicalCheck(makeArrangement(size('m-80x10'), 1), exampleB())
    const simple = mechanicalCheck(makeArrangement(size('m-80x10'), 1), exampleB({ beamType: 'simple' }))
    expect(simple.stress / base.stress).toBeCloseTo(1 / 0.73, 12)
    const plastic = mechanicalCheck(makeArrangement(size('m-80x10'), 1), exampleB({ plasticFactor: 1.5 }))
    expect(plastic.permissibleStress).toBe(375)
    expect(plastic.pass).toBe(true)
  })
  it('Al 6101 default Rp0.2 = 103 N/mm²', () => {
    const m = mechanicalCheck(makeArrangement(size('m-80x10'), 1), exampleB({ material: 'Al' }))
    expect(m.permissibleStress).toBe(103)
  })
})

describe('shortCircuitCheck', () => {
  it('combines thermal and mechanical', () => {
    const r = shortCircuitCheck(makeArrangement(size('m-80x10'), 1), exampleB(), 70)
    expect(r.checked).toBe(true)
    expect(r.thermalPass).toBe(true)
    expect(r.mechanicalPass).toBe(false)
    expect(r.ipKA).toBe(105)
    expect(r.thetaI).toBe(70)
    expect(r.thetaF).toBe(200)
  })
})
