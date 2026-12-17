import { describe, it, expect } from 'vitest'
import { clearanceCheck } from '@/lib/calculations/busbar/clearance'
import { defaultInput } from '@/lib/calculations/busbar/defaults'

describe('clearanceCheck (FR-027)', () => {
  it('IEC U_imp 8 kV → 8 mm; gap = a − pack thickness', () => {
    const c = clearanceCheck({ ...defaultInput('IEC'), phaseSpacing: 100, impulseVoltage: 8 }, 25)
    expect(c.basis).toBe('IEC 61439-1 Table 1')
    expect(c.phaseToPhaseMm).toBe(8)
    expect(c.actualGapMm).toBe(75)
    expect(c.pass).toBe(true)
  })
  it('IEC fails when the gap is below the clearance', () => {
    const c = clearanceCheck({ ...defaultInput('IEC'), phaseSpacing: 30, impulseVoltage: 12 }, 20)
    expect(c.phaseToPhaseMm).toBe(14)
    expect(c.pass).toBe(false)
  })
  it('UL 480 V → 1" air / 2" surface; 240 V → 3/4" / 1-1/4"; 120 V → 1/2" / 3/4"', () => {
    const c480 = clearanceCheck({ ...defaultInput('US'), systemVoltage: 480 }, 12.7)
    expect(c480.basis).toBe('UL 891')
    expect(c480.phaseToPhaseMm).toBeCloseTo(25.4, 9)
    expect(c480.overSurfaceMm).toBeCloseTo(50.8, 9)
    expect(clearanceCheck({ ...defaultInput('US'), systemVoltage: 240 }, 6).phaseToPhaseMm).toBeCloseTo(19.05, 9)
    expect(clearanceCheck({ ...defaultInput('US'), systemVoltage: 240 }, 6).overSurfaceMm).toBeCloseTo(31.75, 9)
    expect(clearanceCheck({ ...defaultInput('US'), systemVoltage: 120 }, 6).phaseToPhaseMm).toBeCloseTo(12.7, 9)
  })
  it('UL fails below 1" at 480 V', () => {
    const c = clearanceCheck({ ...defaultInput('US'), systemVoltage: 480, phaseSpacing: 30 }, 12.7)
    expect(c.actualGapMm).toBeCloseTo(17.3, 9)
    expect(c.pass).toBe(false)
  })
})
