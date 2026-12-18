/**
 * Catalogue enumeration and recommendation (contract §3, plan D6 — revised 2026-12-19).
 * Order: fewest bars per phase → smallest total area → narrower bar. First arrangement that passes wins.
 * Bars thinner than input.minThicknessMm (default 5 mm) are not offered: panel builders use 2–3 mm
 * strips for earthing/light duty, and "smallest area first" otherwise picked packs like 4 × 20 × 2.
 */
import type {
  AmpacityResult, Arrangement, BarSize, BusbarInput, BusbarMaterial, BusbarStandard, DensityResult,
} from '@/types/busbar'
import { IMPERIAL_CATALOGUE, METRIC_CATALOGUE } from '@/lib/standards/busbarData'
import { EPS, makeArrangement, ratingFor } from './ampacity'
import { MM2_PER_IN2 } from './units'

export function catalogueFor(standard: BusbarStandard): BarSize[] {
  return standard === 'US' ? IMPERIAL_CATALOGUE : METRIC_CATALOGUE
}

/** Catalogue sizes the selector may use (thickness ≥ minThicknessMm − 0.5 mm, so 3/8" counts as 10 mm and 1/8" as 3 mm). */
export function sizesFor(input: Pick<BusbarInput, 'standard' | 'minThicknessMm'>): BarSize[] {
  const min = input.minThicknessMm ?? 5
  return catalogueFor(input.standard).filter((s) => s.thicknessMm >= min - 0.5)
}

export function enumerateArrangements(input: BusbarInput): Arrangement[] {
  const counts: (1 | 2 | 3 | 4)[] = input.barsPerPhase === 'auto' ? [1, 2, 3, 4] : [input.barsPerPhase]
  const list: Arrangement[] = []
  for (const size of sizesFor(input)) {
    for (const n of counts) list.push(makeArrangement(size, n))
  }
  return list.sort((a, b) => {
    if (a.n !== b.n) return a.n - b.n
    if (Math.abs(a.totalAreaMm2 - b.totalAreaMm2) > EPS) return a.totalAreaMm2 - b.totalAreaMm2
    return a.size.widthMm - b.size.widthMm
  })
}

/** First arrangement whose derated rating ≥ Ib (ε) and that satisfies the optional predicate. */
export function recommend(
  input: BusbarInput, predicate?: (r: AmpacityResult) => boolean,
): AmpacityResult | null {
  for (const arrangement of enumerateArrangements(input)) {
    const r = ratingFor(arrangement, input)
    if (r.pass && (!predicate || predicate(r))) return r
  }
  return null
}

/** US current-density cross-check: Cu 1000 A/in², Al 700 or 750 A/in² (NEC 366.23(A), R7). */
export function densityCheck(
  arrangement: Arrangement, Ib: number, material: BusbarMaterial, alLimit: 700 | 750,
): DensityResult {
  const aPerMm2 = Ib / arrangement.totalAreaMm2
  const aPerIn2 = aPerMm2 * MM2_PER_IN2
  const limit = material === 'Cu' ? 1000 : alLimit
  return { aPerIn2, aPerMm2, limit, pass: aPerIn2 <= limit + EPS }
}
