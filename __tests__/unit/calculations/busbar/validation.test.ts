import { describe, it, expect } from 'vitest'
import { validateBusbarInput } from '@/lib/validation/busbarValidation'
import { defaultInput } from '@/lib/calculations/busbar/defaults'

describe('busbar input validation', () => {
  it('IEC and US defaults are valid', () => {
    expect(validateBusbarInput(defaultInput('IEC')).success).toBe(true)
    expect(validateBusbarInput(defaultInput('US')).success).toBe(true)
  })
  it('family defaults', () => {
    expect(defaultInput('IEC')).toMatchObject({ ambient: 35, tempRise: 35, frequency: 50, systemVoltage: 400 })
    expect(defaultInput('US')).toMatchObject({ ambient: 40, tempRise: 65, frequency: 60, systemVoltage: 480, densityCheck: true })
  })
  const bad = (patch: Record<string, unknown>, field: string) => {
    const r = validateBusbarInput({ ...defaultInput('IEC'), ...patch } as never)
    expect(r.success).toBe(false)
    expect(Object.keys(r.errors)).toContain(field)
  }
  it('design current must be > 0 and ≤ 10 000 A', () => {
    bad({ designCurrent: 0 }, 'designCurrent')
    bad({ designCurrent: -5 }, 'designCurrent')
    bad({ designCurrent: 12000 }, 'designCurrent')
    bad({ designCurrent: Number.NaN }, 'designCurrent')
  })
  it('temperature rise must be in the family option set', () => {
    bad({ tempRise: 65 }, 'tempRise')
    expect(validateBusbarInput({ ...defaultInput('US'), tempRise: 30 }).success).toBe(true)
  })
  it('ambient range', () => {
    bad({ ambient: 61 }, 'ambient')
    bad({ ambient: -20 }, 'ambient')
  })
  it('phase spacing must exceed the pack thickness', () => {
    bad({ phaseSpacing: 5 }, 'phaseSpacing')
  })
  it('power factor 0.1–1', () => {
    bad({ powerFactor: 1.2 }, 'powerFactor')
  })
  it('DC cannot be 3-phase', () => {
    bad({ currentType: 'DC', phaseConfig: '3P' }, 'phaseConfig')
  })
  it('voltage limits: 1000 V AC, 1500 V DC', () => {
    bad({ systemVoltage: 1100 }, 'systemVoltage')
    expect(validateBusbarInput({ ...defaultInput('IEC'), currentType: 'DC', phaseConfig: '1P', systemVoltage: 1100 }).success).toBe(true)
  })
  it('fault duration range and nullable fault current', () => {
    bad({ faultCurrent: 50, faultDuration: 5 }, 'faultDuration')
    expect(validateBusbarInput({ ...defaultInput('IEC'), faultCurrent: null }).success).toBe(true)
  })
  it('altitude ≤ 5000 m', () => {
    bad({ altitude: 6000 }, 'altitude')
  })
})
