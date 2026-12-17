import { describe, it, expect } from 'vitest'
import {
  mmToIn, inToMm, mm2ToIn2, cToF, fToC, kToFDelta, mToFt, ftToM, kgmToLbft, fmt,
} from '@/lib/calculations/busbar/units'

describe('busbar unit conversions', () => {
  it('length', () => {
    expect(mmToIn(25.4)).toBe(1)
    expect(inToMm(0.375)).toBeCloseTo(9.525, 12)
    expect(mToFt(0.3048)).toBeCloseTo(1, 12)
    expect(ftToM(10)).toBeCloseTo(3.048, 12)
  })
  it('area', () => {
    expect(mm2ToIn2(645.16)).toBeCloseTo(1, 12)
    expect(mm2ToIn2(800)).toBeCloseTo(1.24, 3)
  })
  it('temperature', () => {
    expect(cToF(40)).toBe(104)
    expect(fToC(104)).toBe(40)
    expect(kToFDelta(65)).toBe(117)
  })
  it('mass', () => {
    expect(kgmToLbft(7.12)).toBeCloseTo(4.7844, 4)
  })
  it('round trips stay within 1e-9', () => {
    for (const x of [0.1, 12.7, 152.4, 1234.5]) {
      expect(Math.abs(inToMm(mmToIn(x)) - x)).toBeLessThan(1e-9)
      expect(Math.abs(fToC(cToF(x)) - x)).toBeLessThan(1e-9)
      expect(Math.abs(ftToM(mToFt(x)) - x)).toBeLessThan(1e-9)
    }
  })
  it('fmt', () => {
    expect(fmt(1650, 0)).toBe('1,650')
    expect(fmt(Number.NaN)).toBe('—')
  })
})
