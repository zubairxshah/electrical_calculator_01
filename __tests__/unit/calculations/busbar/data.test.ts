import { describe, it, expect } from 'vitest'
import {
  DIN_TABLE, K2_GRID, PARALLEL_TABLE, IMPERIAL_CATALOGUE, METRIC_CATALOGUE, MATERIALS, IEC_CLEARANCE,
  PEAK_FACTOR_TABLE, AL6101_GRADE_FACTOR, inchLabel,
} from '@/lib/standards/busbarData'

describe('DIN 43671/43670 table (research R1)', () => {
  it('has 26 rows from 12×2 to 200×10', () => {
    expect(DIN_TABLE).toHaveLength(26)
    expect(DIN_TABLE[0]).toMatchObject({ widthMm: 12, thicknessMm: 2 })
    expect(DIN_TABLE[25]).toMatchObject({ widthMm: 200, thicknessMm: 10 })
  })
  it('spot rows match the source verbatim', () => {
    const find = (w: number, t: number) => DIN_TABLE.find((r) => r.widthMm === w && r.thicknessMm === t)!
    expect(find(12, 2)).toEqual({
      widthMm: 12, thicknessMm: 2, cuKgM: 0.21, cu: { acBare: 108, acPaint: 123, dcBare: 108, dcPaint: 123 },
      alKgM: 0.06, al: { acBare: 84, acPaint: 97, dcBare: 84, dcPaint: 97 },
    })
    expect(find(100, 10)).toEqual({
      widthMm: 100, thicknessMm: 10, cuKgM: 8.9, cu: { acBare: 1490, acPaint: 1810, dcBare: 1600, dcPaint: 1940 },
      alKgM: 2.7, al: { acBare: 1190, acPaint: 1480, dcBare: 1240, dcPaint: 1540 },
    })
    expect(find(200, 10).cu).toEqual({ acBare: 2690, acPaint: 3290, dcBare: 3040, dcPaint: 3720 })
    expect(find(200, 10).al).toEqual({ acBare: 2160, acPaint: 2710, dcBare: 2350, dcPaint: 2960 })
  })
  it('ratings increase with painting and never fall for DC', () => {
    for (const r of DIN_TABLE) {
      for (const m of [r.cu, r.al]) {
        expect(m.acPaint).toBeGreaterThan(m.acBare)
        expect(m.dcBare).toBeGreaterThanOrEqual(m.acBare)
        expect(m.dcPaint).toBeGreaterThanOrEqual(m.acPaint)
      }
    }
  })
  it('Cu mass per metre is consistent with 8.89 kg/dm³ within 2 % (source rounding)', () => {
    for (const r of DIN_TABLE) {
      expect(Math.abs(r.cuKgM / ((r.widthMm * r.thicknessMm * 8.89) / 1000) - 1)).toBeLessThan(0.02)
    }
  })
})

describe('k2 grid (research R2)', () => {
  it('is 9 × 12 with the reference point at (35, 65) = 1.00', () => {
    expect(K2_GRID.values).toHaveLength(9)
    K2_GRID.values.forEach((r) => expect(r).toHaveLength(12))
    const i = K2_GRID.airTemps.indexOf(35)
    const j = K2_GRID.barTemps.indexOf(65)
    expect(K2_GRID.values[i][j]).toBe(1)
  })
  it('blank cells are null', () => {
    expect(K2_GRID.values[7].slice(0, 2)).toEqual([null, null])
    expect(K2_GRID.values[8].slice(0, 3)).toEqual([null, null, null])
  })
  it('rows increase monotonically with bar temperature', () => {
    for (const r of K2_GRID.values) {
      const v = r.filter((x): x is number => x !== null)
      for (let k = 1; k < v.length; k++) expect(v[k]).toBeGreaterThan(v[k - 1])
    }
  })
})

describe('parallel table (R3)', () => {
  it('matches the multi-bar ratings', () => {
    expect(PARALLEL_TABLE).toHaveLength(7)
    expect(PARALLEL_TABLE[4]).toEqual({ widthMm: 100, single: 1745, two: 2900, three: 3815 })
  })
})

describe('catalogues', () => {
  it('metric catalogue mirrors the DIN rows', () => {
    expect(METRIC_CATALOGUE).toHaveLength(26)
    expect(METRIC_CATALOGUE[20]).toMatchObject({ id: 'm-80x10', areaMm2: 800, label: '80 × 10 mm' })
  })
  it('imperial catalogue has 22 sizes with exact mm conversion', () => {
    expect(IMPERIAL_CATALOGUE).toHaveLength(22)
    const s = IMPERIAL_CATALOGUE.find((b) => b.id === 'i-6x0.25')!
    expect(s.widthMm).toBeCloseTo(152.4, 9)
    expect(s.thicknessMm).toBeCloseTo(6.35, 9)
    expect(s.areaMm2).toBeCloseTo(967.74, 6)
    expect(s.labelImperial).toBe('6" × 1/4"')
  })
  it('inch labels', () => {
    expect(inchLabel(80, 10)).toBe('3-1/8" × 3/8"')
    expect(inchLabel(76.2, 9.525)).toBe('3" × 3/8"')
    expect(inchLabel(38.1, 3.175)).toBe('1-1/2" × 1/8"')
  })
})

describe('material constants (R8, R11)', () => {
  it('Cu and Al values', () => {
    expect(MATERIALS.Cu).toMatchObject({ rho20: 0.017241, alpha: 0.00393, K: 226, beta: 234.5 })
    expect(MATERIALS.Al1350).toMatchObject({ rho20: 0.02826, alpha: 0.00403, K: 148, beta: 228 })
    expect(MATERIALS.Al6101.rho20).toBe(0.03025)
    expect(AL6101_GRADE_FACTOR).toBeCloseTo(0.966657, 6)
  })
  it('clearance and peak factor tables', () => {
    expect(IEC_CLEARANCE[8]).toBe(8)
    expect(PEAK_FACTOR_TABLE.map((p) => p.n)).toEqual([1.5, 1.7, 2.0, 2.1, 2.2])
  })
})
