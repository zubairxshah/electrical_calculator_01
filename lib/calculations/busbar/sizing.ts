/**
 * Catalogue enumeration and recommendation (contract §3, plan D6).
 * Order: smallest total area → fewer bars → narrower bar. First arrangement that passes wins.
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

export function enumerateArrangements(input: BusbarInput): Arrangement[] {
  const counts: (1 | 2 | 3 | 4)[] = input.barsPerPhase === 'auto' ? [1, 2, 3, 4] : [input.barsPerPhase]
  const list: Arrangement[] = []
  for (const size of catalogueFor(input.standard)) {
    for (const n of counts) list.push(makeArrangement(size, n))
  }
  return list.sort((a, b) => {
    if (Math.abs(a.totalAreaMm2 - b.totalAreaMm2) > EPS) return a.totalAreaMm2 - b.totalAreaMm2
    if (a.n !== b.n) return a.n - b.n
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
