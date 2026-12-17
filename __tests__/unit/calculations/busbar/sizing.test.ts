import { describe, it, expect } from 'vitest'
import { enumerateArrangements, recommend, densityCheck, catalogueFor } from '@/lib/calculations/busbar/sizing'
import { makeArrangement } from '@/lib/calculations/busbar/ampacity'
import { defaultInput } from '@/lib/calculations/busbar/defaults'
import { METRIC_CATALOGUE, IMPERIAL_CATALOGUE } from '@/lib/standards/busbarData'
import type { BusbarInput } from '@/types/busbar'

const exampleA = (patch: Partial<BusbarInput> = {}): BusbarInput => ({
  ...defaultInput('IEC'), designCurrent: 1600, finish: 'painted', enclosure: 'open', faultCurrent: null, ...patch,
})
const exampleC = (patch: Partial<BusbarInput> = {}): BusbarInput => ({
  ...defaultInput('US'), designCurrent: 2000, phaseConfig: '3P', faultCurrent: null, ...patch,
})

describe('catalogue and enumeration', () => {
  it('IEC uses metric sizes, US uses imperial', () => {
    expect(catalogueFor('IEC')).toBe(METRIC_CATALOGUE)
    expect(catalogueFor('US')).toBe(IMPERIAL_CATALOGUE)
  })
  it('auto enumerates 1–4 bars, sorted by area, then bar count, then width', () => {
    const list = enumerateArrangements(exampleA())
    expect(list).toHaveLength(26 * 4)
    for (let i = 1; i < list.length; i++) {
      const p = list[i - 1]
      const c = list[i]
      const ok = p.totalAreaMm2 < c.totalAreaMm2 - 1e-9
        || (Math.abs(p.totalAreaMm2 - c.totalAreaMm2) <= 1e-9 && (p.n < c.n || (p.n === c.n && p.size.widthMm <= c.size.widthMm)))
      expect(ok).toBe(true)
    }
  })
  it('a fixed bar count enumerates only that count', () => {
    const list = enumerateArrangements(exampleA({ barsPerPhase: 2 }))
    expect(list).toHaveLength(26)
    expect(list.every((a) => a.n === 2)).toBe(true)
  })
})

describe('recommend', () => {
  it('Example A (auto) → 3 × 50 × 5 Cu (750 mm²), 1832.4 A, 87.32 %', () => {
    const r = recommend(exampleA())!
    expect(r.arrangement.size.id).toBe('m-50x5')
    expect(r.arrangement.n).toBe(3)
    expect(r.deratedRating).toBeCloseTo(697 * (2390 / 1000) * 1.1, 9)
    expect(r.deratedRating).toBeCloseTo(1832.41, 2)
    expect(r.utilisation * 100).toBeCloseTo(87.32, 2)
  })
  it('Example A with 1 bar per phase → 1 × 80 × 10 Cu, 1650 A, 96.97 %', () => {
    const r = recommend(exampleA({ barsPerPhase: 1 }))!
    expect(r.arrangement.size.id).toBe('m-80x10')
    expect(r.deratedRating).toBeCloseTo(1650, 9)
    expect(r.utilisation * 100).toBeCloseTo(96.97, 2)
  })
  it('Example C → 1 × 1/4" × 6" Cu, 2035.7 A', () => {
    const r = recommend(exampleC())!
    expect(r.arrangement.size.id).toBe('i-6x0.25')
    expect(r.arrangement.n).toBe(1)
    expect(r.deratedRating).toBeCloseTo(2035.7, 1)
    expect(r.utilisation * 100).toBeCloseTo(98.25, 1)
  })
  it('Example E → 3 × 60 × 5 Al 6101 painted, 1622.1 A', () => {
    const r = recommend(exampleA({ material: 'Al' }))!
    expect(r.arrangement.size.id).toBe('m-60x5')
    expect(r.arrangement.n).toBe(3)
    expect(r.deratedRating).toBeCloseTo(655 * (2690 / 1155) * 1.1 * Math.sqrt(57 / 61), 6)
    expect(r.deratedRating).toBeCloseTo(1622.1, 1)
  })
  it('fixed bars per phase is respected', () => {
    // 2 × 40 × 10 and 2 × 80 × 5 tie at 800 mm²; the narrower bar wins (850 × 1.798 × 1.1 = 1681 A)
    const r = recommend(exampleA({ barsPerPhase: 2 }))!
    expect(r.arrangement.n).toBe(2)
    expect(r.arrangement.size.id).toBe('m-40x10')
    expect(r.deratedRating).toBeCloseTo(850 * (1510 / 840) * 1.1, 9)
  })
  it('a rating exactly equal to Ib passes (ε comparison)', () => {
    const r = recommend(exampleA({ designCurrent: 1650, barsPerPhase: 1 }))!
    expect(r.arrangement.size.id).toBe('m-80x10')
    expect(r.utilisation).toBeCloseTo(1, 12)
  })
  it('returns null when nothing in the catalogue is large enough', () => {
    expect(recommend(exampleA({ designCurrent: 10000, material: 'Al', barsPerPhase: 1 }))).toBeNull()
  })
  it('honours an extra predicate', () => {
    const r = recommend(exampleA({ barsPerPhase: 1 }), (a) => a.arrangement.totalAreaMm2 >= 1200)!
    expect(r.arrangement.size.id).toBe('m-120x10')
  })
})

describe('densityCheck (NEC 366.23 / FR-029)', () => {
  it('Example C: 2000 A on 1.5 in² = 1333 A/in² > 1000 → fail', () => {
    const size = IMPERIAL_CATALOGUE.find((s) => s.id === 'i-6x0.25')!
    const d = densityCheck(makeArrangement(size, 1), 2000, 'Cu', 700)
    expect(d.aPerIn2).toBeCloseTo(1333.33, 2)
    expect(d.aPerMm2).toBeCloseTo(2000 / 967.74, 6)
    expect(d.limit).toBe(1000)
    expect(d.pass).toBe(false)
  })
  it('Al limit 700 or 750 A/in²', () => {
    const size = IMPERIAL_CATALOGUE.find((s) => s.id === 'i-4x0.25')!
    expect(densityCheck(makeArrangement(size, 1), 720, 'Al', 700).pass).toBe(false)
    expect(densityCheck(makeArrangement(size, 1), 720, 'Al', 750).pass).toBe(true)
  })
})
