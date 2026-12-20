import { describe, it, expect } from 'vitest'
import { calculateBusbar } from '@/lib/calculations/busbar/calculate'
import { defaultInput } from '@/lib/calculations/busbar/defaults'
import {
  AMBIENT_PRESETS, optionsByBarCount, ratingChart, ratingOf, simpleInput, validateSimple,
} from '@/lib/calculations/busbar/simple'
import { recommend } from '@/lib/calculations/busbar/sizing'
import type { BusbarInput } from '@/types/busbar'

/** Everyday case: Cu, bare, edge-mounted, ventilated panel, 35 °C room, IEC +35 K. */
const panel = (patch: Partial<BusbarInput> = {}): BusbarInput => simpleInput({ ...defaultInput('IEC'), ...patch })

describe('real-world sanity (user report 2026-12-19: 20 × 5 Cu should carry 200 A+)', () => {
  it('20 × 5 Cu in a ventilated panel = 274 A (DIN 43671) × 1.10 (k2 35/70 °C) × 0.80 = 241 A', () => {
    const r = ratingOf(panel(), 'm-20x5', 1)!
    expect(r.baseRating).toBe(274)
    expect(r.deratedRating).toBeCloseTo(274 * 1.1 * 0.8, 9)
    expect(r.deratedRating).toBeGreaterThan(200)
  })
  it('20 × 5 Cu in open air = 301 A', () => {
    expect(ratingOf(panel({ enclosure: 'open' }), 'm-20x5', 1)!.deratedRating).toBeCloseTo(274 * 1.1, 9)
  })
  it.each([
    [200, 'm-20x5'],
    [250, 'm-25x5'],
    [400, 'm-40x5'],
    [630, 'm-80x5'],
    [1000, 'm-80x10'],
  ])('%i A Cu in a ventilated panel → single %s', (amps, id) => {
    const r = recommend(panel({ designCurrent: amps }))!
    expect(r.arrangement.n).toBe(1)
    expect(r.arrangement.size.id).toBe(id)
  })
  it('200 A Al → 25 × 5 (20 × 5 Al gives only ~182 A)', () => {
    expect(ratingOf(panel({ material: 'Al' }), 'm-20x5', 1)!.deratedRating).toBeLessThan(200)
    expect(recommend(panel({ material: 'Al', designCurrent: 200 }))!.arrangement.size.id).toBe('m-25x5')
  })
  it('the default input no longer applies a 50 kA / 1 s fault — 200 A is not upsized to 120 × 10', () => {
    const r = calculateBusbar({ ...defaultInput('IEC'), designCurrent: 200 })
    expect(defaultInput('IEC').faultCurrent).toBeNull()
    expect(defaultInput('US').faultCurrent).toBeNull()
    expect(r.recommended!.arrangement.size.id).toBe('m-20x5')
    expect(r.upsized).toEqual([])
  })
  it('in-panel current density of every single bar ≥ 5 mm sits within the 1.1–2.5 A/mm² practice band', () => {
    for (const row of ratingChart(panel())) {
      const density = row.one / row.size.areaMm2
      expect(density).toBeGreaterThan(1.1)
      expect(density).toBeLessThan(2.5)
    }
  })
})

describe('simple-mode helpers', () => {
  it('simpleInput pins the everyday case and ignores advanced settings', () => {
    const s = simpleInput({
      ...defaultInput('IEC'), faultCurrent: 50, barsPerPhase: 1, minThicknessMm: 2, orientation: 'flatwise',
      factorOverrides: { enclosure: 0.5 }, tempRise: 70, altitude: 3000, currentType: 'DC', phaseConfig: '1P',
    })
    expect(s).toMatchObject({
      faultCurrent: null, barsPerPhase: 'auto', minThicknessMm: 5, orientation: 'edgewise', factorOverrides: {},
      tempRise: 35, altitude: 0, currentType: 'AC', phaseConfig: '3P',
    })
    expect(simpleInput(defaultInput('US')).tempRise).toBe(65)
  })
  it('ratingChart is ascending by 1-bar rating; thin strips only on request', () => {
    const chart = ratingChart(panel())
    expect(chart).toHaveLength(18)
    for (let i = 1; i < chart.length; i++) expect(chart[i].one).toBeGreaterThanOrEqual(chart[i - 1].one)
    expect(chart.every((r) => r.two > r.one)).toBe(true)
    expect(ratingChart(panel(), 2)).toHaveLength(26)
  })
  it('optionsByBarCount gives the best 1-, 2- and 3-bar arrangement', () => {
    const opts = optionsByBarCount(panel({ designCurrent: 1600 }))
    expect(opts.map((o) => o.n)).toEqual([1, 2, 3])
    expect(opts[0].result!.arrangement.size.id).toBe('m-160x10')
    for (const o of opts) {
      expect(o.result!.arrangement.n).toBe(o.n)
      expect(o.result!.deratedRating).toBeGreaterThanOrEqual(1600)
    }
  })
  it('ratingOf returns null for an unknown size', () => {
    expect(ratingOf(panel(), 'nope', 1)).toBeNull()
  })
})

describe('simple mode — ambient presets + maximum bar temperature', () => {
  const r20x5 = (patch: Partial<BusbarInput>) => ratingOf(panel(patch), 'm-20x5', 1)!.deratedRating

  it('rise = max bar temp − ambient', () => {
    expect(panel({ ambient: 45, maxBarTemp: 85 }).tempRise).toBe(40)
    expect(panel({ ambient: 35, maxBarTemp: 70 }).tempRise).toBe(35)
  })
  it('defaults reproduce the advanced defaults (IEC 35 + 35 = 70 °C, UL 40 + 65 = 105 °C)', () => {
    expect(defaultInput('IEC').maxBarTemp).toBe(70)
    expect(defaultInput('US').maxBarTemp).toBe(105)
    expect(simpleInput(defaultInput('US')).tempRise).toBe(65)
  })
  it('a hotter room derates: 20 × 5 Cu, bars ≤ 70 °C — 35 °C 241 A, 45 °C 198 A, 50 °C 175 A (DIN k2)', () => {
    expect(r20x5({ ambient: 35, maxBarTemp: 70 })).toBeCloseTo(274 * 1.1 * 0.8, 9)
    expect(r20x5({ ambient: 45, maxBarTemp: 70 })).toBeCloseTo(274 * 0.9 * 0.8, 9)
    expect(r20x5({ ambient: 50, maxBarTemp: 70 })).toBeCloseTo(274 * 0.8 * 0.8, 9)
  })
  it('a higher bar temperature limit raises the rating: 20 × 5 Cu at 35 °C, bars ≤ 85 °C = 274 × 1.30 × 0.8', () => {
    expect(r20x5({ ambient: 35, maxBarTemp: 85 })).toBeCloseTo(274 * 1.3 * 0.8, 9)
    expect(r20x5({ ambient: 35, maxBarTemp: 105 })).toBeGreaterThan(r20x5({ ambient: 35, maxBarTemp: 90 }))
  })
  it('every preset × bar temperature combination with ≥ 10 K margin evaluates without a k2 range error', () => {
    for (const ambient of AMBIENT_PRESETS) {
      for (const maxBarTemp of [70, 85, 90, 105] as const) {
        if (maxBarTemp - ambient < 10) continue
        expect(() => ratingChart(panel({ ambient, maxBarTemp }))).not.toThrow()
      }
    }
  })
  it('validateSimple: accepts the derived rise, rejects < 10 K margin', () => {
    expect(validateSimple({ ...defaultInput('IEC'), ambient: 45, maxBarTemp: 85 }).success).toBe(true)
    const bad = validateSimple({ ...defaultInput('IEC'), ambient: 55, maxBarTemp: 70 })
    expect(bad.success).toBe(true) // 15 K margin is fine
    const tooHot = validateSimple({ ...defaultInput('IEC'), ambient: 65, maxBarTemp: 70 })
    expect(tooHot.success).toBe(false)
    expect(tooHot.errors.maxBarTemp).toMatch(/at least 10 °C above/)
    expect(validateSimple({ ...defaultInput('IEC'), designCurrent: -1 }).errors.designCurrent).toBeDefined()
  })
})
