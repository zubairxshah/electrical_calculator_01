import { describe, it, expect } from 'vitest'
import { calculateBusbar, compareMaterials, massPerMetre } from '@/lib/calculations/busbar/calculate'
import { defaultInput } from '@/lib/calculations/busbar/defaults'
import type { BusbarInput } from '@/types/busbar'

const exampleA = (patch: Partial<BusbarInput> = {}): BusbarInput => ({
  ...defaultInput('IEC'), designCurrent: 1600, finish: 'painted', enclosure: 'open', faultCurrent: null, ...patch,
})
const exampleB = (patch: Partial<BusbarInput> = {}): BusbarInput => exampleA({
  barsPerPhase: 1, faultCurrent: 50, faultDuration: 1, peakMethod: 'table', phaseSpacing: 100, supportSpan: 500, ...patch,
})
const codes = (r: ReturnType<typeof calculateBusbar>) => r.alerts.map((a) => a.code)

describe('calculateBusbar — US1 sizing', () => {
  it('Example A: 1 × 80 × 10 Cu (fewest bars first), every factor carries a reference, SC not checked', () => {
    const r = calculateBusbar(exampleA())
    expect(r.noSolution).toBe(false)
    expect(r.recommended!.arrangement.size.id).toBe('m-80x10')
    expect(r.recommended!.arrangement.n).toBe(1)
    expect(r.recommended!.factors.length).toBeGreaterThanOrEqual(7)
    r.recommended!.factors.forEach((f) => expect(f.reference).not.toBe(''))
    expect(r.shortCircuit!.checked).toBe(false)
    expect(r.upsized).toEqual([])
  })
  it('NO_SOLUTION with alternatives for 10 000 A Al, 1 bar per phase', () => {
    const r = calculateBusbar(exampleA({ designCurrent: 10000, material: 'Al', barsPerPhase: 1 }))
    expect(r.noSolution).toBe(true)
    expect(r.recommended).toBeNull()
    expect(codes(r)).toContain('NO_SOLUTION')
    expect(r.alternatives).toContain('Allow more bars per phase (up to 4)')
    expect(r.alternatives).toContain('Use copper instead of aluminium')
  })
  it('k2 range error surfaces as a blocking NO_SOLUTION alert', () => {
    const r = calculateBusbar(exampleA({ ambient: 55, tempRise: 70, standard: 'IEC' }))
    // 55 + 70 = 125 °C > 120 °C grid limit
    expect(r.noSolution).toBe(true)
    expect(r.alerts[0].message).toMatch(/k2 range/)
  })
  it('override of a failing size → OVERRIDE_FAILS and isOverride', () => {
    const r = calculateBusbar(exampleA(), { sizeId: 'm-40x10', n: 1 })
    expect(r.isOverride).toBe(true)
    expect(r.recommended!.arrangement.size.id).toBe('m-40x10')
    expect(r.recommended!.pass).toBe(false)
    expect(codes(r)).toContain('OVERRIDE_FAILS')
  })
  it('override of a passing size has no OVERRIDE_FAILS', () => {
    const r = calculateBusbar(exampleA(), { sizeId: 'm-100x10', n: 1 })
    expect(codes(r)).not.toContain('OVERRIDE_FAILS')
  })
  it('US results carry US_BASIS and the DENSITY warning (Example C)', () => {
    const r = calculateBusbar({ ...defaultInput('US'), designCurrent: 2000, phaseConfig: '3P', faultCurrent: null })
    expect(r.recommended!.arrangement.size.id).toBe('i-6x0.25')
    expect(codes(r)).toContain('US_BASIS')
    expect(codes(r)).toContain('DENSITY')
    expect(r.auxiliary!.density!.aPerIn2).toBeCloseTo(1333.3, 1)
  })
  it('engineering default and aluminium joint advisories', () => {
    const r = calculateBusbar(exampleA({ material: 'Al', enclosure: 'sealed' }))
    expect(codes(r)).toContain('ENGINEERING_DEFAULT')
    expect(codes(r)).toContain('AL_JOINTS')
  })
  it('TEMP_OVER_105 when ambient + rise > 105 °C', () => {
    const r = calculateBusbar({ ...defaultInput('US'), ambient: 45, tempRise: 65, faultCurrent: null })
    expect(codes(r)).toContain('TEMP_OVER_105')
  })
  it('altitude and ambient-clamp info alerts', () => {
    const r = calculateBusbar(exampleA({ altitude: 3000, ambient: 10 }))
    expect(codes(r)).toContain('ALTITUDE')
    expect(codes(r)).toContain('AMBIENT_CLAMPED')
  })
})

describe('calculateBusbar — US2 short-circuit upsizing', () => {
  it('Example B: 1 × 80 × 10 thermal-only → 1 × 120 × 10, mechanical flag', () => {
    const r = calculateBusbar(exampleB())
    expect(r.thermalOnly!.arrangement.size.id).toBe('m-80x10')
    expect(r.recommended!.arrangement.size.id).toBe('m-120x10')
    expect(r.upsized).toEqual(['mechanical'])
    expect(codes(r)).toContain('UPSIZED_SC_MECH')
    expect(codes(r)).not.toContain('UPSIZED_SC_THERMAL')
    const msg = r.alerts.find((a) => a.code === 'UPSIZED_SC_MECH')!.message
    expect(msg).toMatch(/Upsized due to Short-Circuit Mechanical Withstand/)
    expect(msg).toMatch(/437 mm/)
    expect(r.shortCircuit!.checked).toBe(true)
    expect(r.shortCircuit!.mechanicalPass).toBe(true)
    expect(r.shortCircuit!.stress).toBeCloseTo(217.8, 1)
    expect(r.shortCircuit!.maxSpanMm).toBeGreaterThan(500)
  })
  it('thermal upsizing flag for a long, heavy fault', () => {
    const r = calculateBusbar(exampleA({
      designCurrent: 400, barsPerPhase: 1, faultCurrent: 100, faultDuration: 3, supportSpan: 100,
    }))
    expect(r.upsized).toContain('thermal')
    expect(codes(r)).toContain('UPSIZED_SC_THERMAL')
    expect(r.recommended!.arrangement.totalAreaMm2).toBeGreaterThanOrEqual(r.shortCircuit!.sMinMm2)
  })
  it('no SC solution reports the reason and keeps the thermal-only arrangement', () => {
    const r = calculateBusbar(exampleB({ faultCurrent: 150, supportSpan: 3000 }))
    expect(r.noSolution).toBe(true)
    expect(r.thermalOnly).not.toBeNull()
    expect(r.alerts[0].message).toMatch(/short-circuit/)
    expect(r.alternatives).toContain('Reduce the insulator support span')
  })
})

describe('calculateBusbar — US4 auxiliary wiring', () => {
  it('Example D values flow through', () => {
    const r = calculateBusbar(exampleA({ barsPerPhase: 1, faultCurrent: 50, faultDuration: 1, supportSpan: 400 }))
    expect(r.recommended!.arrangement.size.id).toBe('m-80x10')
    expect(r.auxiliary!.deltaTActual).toBeCloseTo(33.333, 2)
    expect(r.auxiliary!.voltageDropPct).toBeCloseTo(0.1181, 3)
    expect(r.auxiliary!.pe.size!.id).toBe('m-40x10')
    expect(r.auxiliary!.neutral!.rating!.arrangement.size.id).toBe('m-80x10')
    expect(r.clearance!.pass).toBe(true)
  })
  it('VD_OVER_1 and CLEARANCE warnings', () => {
    const r = calculateBusbar(exampleA({ barsPerPhase: 1, runLength: 80, phaseSpacing: 15, impulseVoltage: 12 }))
    expect(codes(r)).toContain('VD_OVER_1')
    expect(codes(r)).toContain('CLEARANCE')
    expect(codes(r)).toContain('SPACING_SMALL')
  })
})

describe('compareMaterials — US5', () => {
  it('Example A/E: Cu 1 × 80 × 10 vs Al 1 × 120 × 10', () => {
    const c = compareMaterials(exampleA())
    expect(c.cu.recommended!.arrangement.size.id).toBe('m-80x10')
    expect(c.al.recommended!.arrangement.size.id).toBe('m-120x10')
    expect(c.al.recommended!.arrangement.n).toBe(1)
    expect(massPerMetre(c.cu.recommended!, 'Cu')).toBeCloseTo(7.12, 9)
    expect(massPerMetre(c.al.recommended!, 'Al')).toBeCloseTo(3.24, 9)
  })
  it('mass for imperial bars from density', () => {
    const r = calculateBusbar({ ...defaultInput('US'), designCurrent: 2000, phaseConfig: '3P', faultCurrent: null })
    expect(massPerMetre(r.recommended!, 'Cu')).toBeCloseTo((967.74 * 8.89) / 1000, 6)
  })
})
