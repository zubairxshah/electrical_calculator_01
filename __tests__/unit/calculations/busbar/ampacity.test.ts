import { describe, it, expect } from 'vitest'
import {
  k2, barTempForK2, fitCoefficients, baseRating, kParallel, kAltitude, ratingFor, makeArrangement,
} from '@/lib/calculations/busbar/ampacity'
import { DIN_TABLE, METRIC_CATALOGUE, IMPERIAL_CATALOGUE } from '@/lib/standards/busbarData'
import { defaultInput } from '@/lib/calculations/busbar/defaults'
import type { BusbarInput } from '@/types/busbar'

const size = (id: string) => [...METRIC_CATALOGUE, ...IMPERIAL_CATALOGUE].find((s) => s.id === id)!

/** Quickstart Example A inputs */
const exampleA = (patch: Partial<BusbarInput> = {}): BusbarInput => ({
  ...defaultInput('IEC'),
  designCurrent: 1600,
  finish: 'painted',
  enclosure: 'open',
  faultCurrent: null,
  ...patch,
})

describe('k2 — DIN 43671 bilinear (R2)', () => {
  it('returns grid points exactly', () => {
    expect(k2(35, 65)).toBe(1)
    expect(k2(35, 70)).toBeCloseTo(1.1, 12)
    expect(k2(40, 110)).toBeCloseTo(1.55, 12)
    expect(k2(20, 50)).toBeCloseTo(1.0, 12)
  })
  it('interpolates between bar temperatures and air temperatures', () => {
    expect(k2(40, 105)).toBeCloseTo(1.5, 12) // (1.45 + 1.55) / 2
    expect(k2(37.5, 65)).toBeCloseTo(0.95, 12) // (1.00 + 0.90) / 2
    expect(k2(32.5, 67.5)).toBeCloseTo((1.1 + 1.15 + 1.0 + 1.1) / 4, 12)
  })
  it('clamps air below 20 °C to the 20 °C row (conservative)', () => {
    expect(k2(10, 65)).toBeCloseTo(1.25, 12)
  })
  it('throws outside the grid or at blank cells', () => {
    expect(() => k2(61, 100)).toThrow(RangeError)
    expect(() => k2(35, 121)).toThrow(RangeError)
    expect(() => k2(35, 45)).toThrow(RangeError)
    expect(() => k2(55, 55)).toThrow(RangeError)
    expect(() => k2(57.5, 62)).toThrow(RangeError) // touches a null cell in the 60 °C row
  })
})

describe('barTempForK2 — inverse along the row', () => {
  it('Example D: 1.06667 at 35 °C → 68.33 °C', () => {
    const r = barTempForK2(35, 1.1 * 1600 / 1650)
    expect(r.bar).toBeCloseTo(68.3333, 3)
    expect(r.belowTable).toBe(false)
  })
  it('returns the first grid temperature when below the table', () => {
    const r = barTempForK2(35, 0.5)
    expect(r.bar).toBe(50)
    expect(r.belowTable).toBe(true)
  })
  it('round-trips with k2', () => {
    for (const bar of [57, 66, 88, 104]) {
      expect(barTempForK2(40, k2(40, bar)).bar).toBeCloseTo(bar, 9)
    }
  })
})

describe('fitted DIN model (R6)', () => {
  it('Cu AC bare coefficients', () => {
    const c = fitCoefficients('Cu', 'acBare')
    expect(c.c).toBeCloseTo(1.85755, 4)
    expect(c.a).toBeCloseTo(0.50927, 4)
    expect(c.b).toBeCloseTo(0.36065, 4)
  })
  it('reproduces every DIN row within 3.5 % for all 8 columns', () => {
    for (const material of ['Cu', 'Al'] as const) {
      for (const col of ['acBare', 'acPaint', 'dcBare', 'dcPaint'] as const) {
        const f = fitCoefficients(material, col)
        for (const r of DIN_TABLE) {
          const A = r.widthMm * r.thicknessMm
          const p = 2 * (r.widthMm + r.thicknessMm)
          const pred = Math.exp(f.c + f.a * Math.log(A) + f.b * Math.log(p))
          const actual = (material === 'Cu' ? r.cu : r.al)[col]
          expect(Math.abs(pred / actual - 1)).toBeLessThan(0.035)
        }
      }
    }
  })
})

describe('baseRating', () => {
  it('uses the DIN table for metric sizes', () => {
    expect(baseRating(size('m-100x10'), 'Cu', 'acBare')).toEqual({ value: 1490, source: 'DIN table', extrapolated: false })
    expect(baseRating(size('m-100x10'), 'Al', 'dcPaint').value).toBe(1540)
  })
  it('uses the fit for imperial sizes (Example C 1/4" × 6" Cu bare = 1696.4 A)', () => {
    const r = baseRating(size('i-6x0.25'), 'Cu', 'acBare')
    expect(r.source).toBe('DIN fit')
    expect(r.value).toBeCloseTo(1696.42, 1)
    expect(r.extrapolated).toBe(false)
  })
  it('flags 1/2" bars as extrapolated beyond the 10 mm DIN maximum', () => {
    expect(baseRating(size('i-4x0.5'), 'Cu', 'acBare').extrapolated).toBe(true)
  })
})

describe('kParallel (R3)', () => {
  it('single bar = 1', () => expect(kParallel(1, 100)).toBe(1))
  it('table points', () => {
    expect(kParallel(2, 40)).toBeCloseTo(1510 / 840, 12)
    expect(kParallel(3, 100)).toBeCloseTo(3815 / 1745, 12)
  })
  it('interpolates linearly by width', () => {
    const k80 = 2470 / 1450
    const k100 = 2900 / 1745
    expect(kParallel(2, 90)).toBeCloseTo((k80 + k100) / 2, 12)
  })
  it('clamps widths outside 40–160 mm', () => {
    expect(kParallel(2, 20)).toBeCloseTo(1510 / 840, 12)
    expect(kParallel(3, 200)).toBeCloseTo(5500 / 2700, 12)
  })
  it('4 bars = 3-bar ratio × 3.0/2.45', () => {
    expect(kParallel(4, 40)).toBeCloseTo((2070 / 840) * (3 / 2.45), 12)
    expect(kParallel(4, 40)).toBeCloseTo(3.017, 3)
  })
})

describe('kAltitude (R5)', () => {
  it('IEC: 1.0 up to 2000 m, then −2 % per 1000 m', () => {
    expect(kAltitude(2000, 'IEC')).toBe(1)
    expect(kAltitude(3000, 'IEC')).toBeCloseTo(0.98, 12)
  })
  it('US: 1.0 up to 1000 m', () => {
    expect(kAltitude(1000, 'US')).toBe(1)
    expect(kAltitude(2000, 'US')).toBeCloseTo(0.98, 12)
    expect(kAltitude(3600, 'US')).toBeCloseTo(0.948, 12)
  })
})

describe('ratingFor', () => {
  it('Example A: 1 × 80 × 10 Cu painted, 35 °C, +35 K, open, edgewise → 1650 A', () => {
    const r = ratingFor(makeArrangement(size('m-80x10'), 1), exampleA())
    expect(r.baseRating).toBe(1240)
    expect(r.deratedRating).toBeCloseTo(1650, 9)
    expect(r.utilisation).toBeCloseTo(1600 / 1650, 12)
    expect(r.pass).toBe(true)
    const f = Object.fromEntries(r.factors.map((x) => [x.key, x.value]))
    expect(f.temp).toBeCloseTo(1.1, 12)
    expect(f.finish).toBeCloseTo(1500 / 1240, 12)
    expect(f.frequency).toBe(1)
    expect(f.parallel).toBe(1)
    expect(f.enclosure).toBe(1)
    expect(f.orientation).toBe(1)
    expect(f.altitude).toBe(1)
    for (const x of r.factors) expect(x.reference.length).toBeGreaterThan(0)
  })
  it('DC uses the DC/AC column ratio', () => {
    const r = ratingFor(makeArrangement(size('m-100x10'), 1), exampleA({ currentType: 'DC', phaseConfig: '1P', finish: 'bare' }))
    const f = r.factors.find((x) => x.key === 'frequency')!
    expect(f.value).toBeCloseTo(1600 / 1490, 12)
    expect(r.deratedRating).toBeCloseTo(1600 * 1.1, 9)
  })
  it('Al 6101 applies √(57/61); Al 1350 does not', () => {
    const al6101 = ratingFor(makeArrangement(size('m-100x10'), 1), exampleA({ material: 'Al', finish: 'bare' }))
    expect(al6101.deratedRating).toBeCloseTo(1190 * 1.1 * Math.sqrt(57 / 61), 9)
    expect(al6101.factors.some((x) => x.key === 'grade')).toBe(true)
    const al1350 = ratingFor(makeArrangement(size('m-100x10'), 1), exampleA({ material: 'Al', alGrade: '1350', finish: 'bare' }))
    expect(al1350.deratedRating).toBeCloseTo(1190 * 1.1, 9)
  })
  it('enclosure, orientation and altitude defaults multiply in and are flagged [E]', () => {
    const r = ratingFor(makeArrangement(size('m-100x10'), 1), exampleA({ enclosure: 'sealed', orientation: 'flatwise', altitude: 3000 }))
    expect(r.deratedRating).toBeCloseTo(1810 * 1.1 * 0.7 * 0.8 * 0.98, 9)
    expect(r.factors.find((x) => x.key === 'enclosure')!.engineeringDefault).toBe(true)
    expect(r.factors.find((x) => x.key === 'orientation')!.engineeringDefault).toBe(true)
  })
  it('factor overrides replace the defaults and stay flagged', () => {
    const r = ratingFor(makeArrangement(size('m-100x10'), 1), exampleA({ enclosure: 'ventilated', factorOverrides: { enclosure: 0.9 } }))
    const f = r.factors.find((x) => x.key === 'enclosure')!
    expect(f.value).toBe(0.9)
    expect(f.engineeringDefault).toBe(true)
    expect(f.basis).toMatch(/override/i)
  })
  it('ambient below 20 °C is evaluated at 20 °C air with the same rise (k2(20, 55) = 1.15)', () => {
    const r = ratingFor(makeArrangement(size('m-100x10'), 1), exampleA({ ambient: 10 }))
    expect(r.factors.find((x) => x.key === 'temp')!.value).toBeCloseTo(1.15, 12)
  })
  it('US: k2(40, 105) = 1.50 (Example C)', () => {
    const r = ratingFor(makeArrangement(size('i-6x0.25'), 1), { ...defaultInput('US'), designCurrent: 2000, phaseConfig: '3P' })
    expect(r.factors.find((x) => x.key === 'temp')!.value).toBeCloseTo(1.5, 12)
    expect(r.deratedRating).toBeCloseTo(2035.7, 1)
  })
  it('makeArrangement: gap = thickness', () => {
    const a = makeArrangement(size('m-80x5'), 3)
    expect(a.totalAreaMm2).toBe(1200)
    expect(a.packThicknessMm).toBe(25)
  })
})
