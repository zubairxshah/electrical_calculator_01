/**
 * Simple-mode helpers (2026-12-19). The simple page asks only for current, material, installation,
 * ambient, maximum bar temperature and finish; everything else is pinned to the everyday panel-builder
 * case below, so the answer matches a DIN 43671 rating chart corrected for the enclosure and temperature.
 *
 * Temperature: panel builders fix the maximum bar temperature (limited by what touches the bar — PVC
 * cable lugs 70 °C, XLPE 90 °C, bolted bare joints ~105 °C) and derate for a hot room. So the rise is
 * maxBarTemp − ambient, and DIN 43671 k2(air, bar) falls as the room gets hotter.
 */
import type { AmpacityResult, BarSize, BusbarInput, MaxBarTemp } from '@/types/busbar'
import { validateBusbarInput, type BusbarValidation } from '@/lib/validation/busbarValidation'
import { makeArrangement, ratingFor } from './ampacity'
import { catalogueFor, recommend, sizesFor } from './sizing'

/** Ambient presets (°C) */
export const AMBIENT_PRESETS = [25, 30, 35, 40, 45, 50, 55] as const

/** Maximum bar temperature choices with the reason a user would pick each */
export const MAX_BAR_TEMP_OPTIONS: { value: MaxBarTemp; label: string }[] = [
  { value: 70, label: '70 °C: PVC cables connected (conservative)' },
  { value: 85, label: '85 °C: typical panel design' },
  { value: 90, label: '90 °C: XLPE cables connected' },
  { value: 105, label: '105 °C: bolted bare/plated joints (IEC 61439 / UL 891 max.)' },
]

/** Smallest margin between ambient and bar temperature that the DIN k2 grid covers sensibly */
export const MIN_SIMPLE_RISE = 10

/** The engine input simple mode actually evaluates. */
export function simpleInput(input: BusbarInput): BusbarInput {
  return {
    ...input,
    currentType: 'AC',
    phaseConfig: '3P',
    barsPerPhase: 'auto',
    minThicknessMm: 5,
    orientation: 'edgewise',
    factorOverrides: {},
    tempRise: input.maxBarTemp - input.ambient,
    altitude: 0,
    faultCurrent: null,
    densityCheck: false,
  }
}

/**
 * Simple-mode validation: the stored input's own fields, plus the bar-temperature margin. The derived
 * rise is not one of the fixed IEC / UL steps, so the simple input itself is not run through that rule.
 */
export function validateSimple(input: BusbarInput): BusbarValidation {
  const base = validateBusbarInput({ ...input, tempRise: RISE_OK[input.standard] })
  const errors = { ...base.errors }
  if (Number.isFinite(input.ambient) && input.maxBarTemp - input.ambient < MIN_SIMPLE_RISE) {
    errors.maxBarTemp = `Maximum bar temperature must be at least ${MIN_SIMPLE_RISE} °C above the room temperature — choose a higher bar temperature`
  }
  return { success: Object.keys(errors).length === 0, errors }
}
const RISE_OK = { IEC: 35, US: 65 } as const

export interface ChartRow {
  size: BarSize
  /** Derated rating of 1 and 2 bars per phase (A) */
  one: number
  two: number
}

/** Rating chart under the given conditions — every catalogue size with thickness ≥ minThickness. */
export function ratingChart(input: BusbarInput, minThicknessMm: 2 | 3 | 5 | 10 = 5): ChartRow[] {
  return sizesFor({ standard: input.standard, minThicknessMm })
    .map((size) => ({
      size,
      one: ratingFor(makeArrangement(size, 1), input).deratedRating,
      two: ratingFor(makeArrangement(size, 2), input).deratedRating,
    }))
    .sort((a, b) => a.one - b.one)
}

/** Smallest passing arrangement with exactly n bars per phase, for n = 1, 2, 3. */
export function optionsByBarCount(input: BusbarInput): { n: 1 | 2 | 3; result: AmpacityResult | null }[] {
  return ([1, 2, 3] as const).map((n) => ({ n, result: recommend({ ...input, barsPerPhase: n }) }))
}

/** Rating of a specific size and bar count ("what can this bar carry?"). */
export function ratingOf(input: BusbarInput, sizeId: string, n: 1 | 2 | 3 | 4): AmpacityResult | null {
  const size = catalogueFor(input.standard).find((s) => s.id === sizeId)
  return size ? ratingFor(makeArrangement(size, n), input) : null
}
