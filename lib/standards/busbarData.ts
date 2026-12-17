/**
 * Busbar reference data (feature 016). Transcribed per specs/016-busbar-sizing/research.md.
 *
 * - DIN_TABLE: DIN 43671 (E-Cu F30) / DIN 43670 (E-Al) continuous currents, single bar,
 *   +35 °C still interior air, +65 °C bar, vertical (edgewise) position. Source: Druseidt
 *   Catalogue 4 technical appendix, "Table for the current load of copper- and aluminium busbars
 *   acc. to DIN 43671 and 43670" (R1). "AC" columns apply up to 60 Hz.
 * - K2_GRID: DIN 43671 correction factor k2 (air temp × bar temp), EM catalogue Annex-1 (R2).
 * - PARALLEL_TABLE: multi-bar / single-bar rating ratios, DIN 43671 basis, Druseidt (R3).
 * Values marked [E] are engineering defaults flagged for user verification (tasks T043).
 */
import type { BarSize, DinRow, ImpulseVoltage } from '@/types/busbar'

const row = (
  w: number, t: number, cuKgM: number, cu: [number, number, number, number],
  alKgM: number, al: [number, number, number, number],
): DinRow => ({
  widthMm: w,
  thicknessMm: t,
  cuKgM,
  cu: { acBare: cu[0], acPaint: cu[1], dcBare: cu[2], dcPaint: cu[3] },
  alKgM,
  al: { acBare: al[0], acPaint: al[1], dcBare: al[2], dcPaint: al[3] },
})

/** DIN 43671 / 43670 — columns: [AC bare, AC painted, DC bare, DC painted] */
export const DIN_TABLE: DinRow[] = [
  row(12, 2, 0.21, [108, 123, 108, 123], 0.06, [84, 97, 84, 97]),
  row(15, 2, 0.27, [128, 148, 128, 148], 0.08, [100, 118, 100, 118]),
  row(15, 3, 0.4, [162, 187, 162, 187], 0.12, [126, 148, 126, 148]),
  row(20, 2, 0.36, [162, 189, 162, 189], 0.11, [127, 150, 127, 150]),
  row(20, 3, 0.53, [204, 237, 204, 237], 0.16, [159, 188, 159, 188]),
  row(20, 5, 0.89, [274, 319, 274, 320], 0.27, [214, 254, 214, 254]),
  row(20, 10, 1.78, [427, 497, 428, 499], 0.54, [331, 393, 331, 393]),
  row(25, 3, 0.67, [245, 287, 245, 287], 0.2, [190, 228, 191, 228]),
  row(25, 5, 1.115, [327, 384, 327, 384], 0.34, [255, 305, 255, 305]),
  row(30, 3, 0.8, [285, 337, 286, 337], 0.24, [222, 267, 222, 268]),
  row(30, 5, 1.34, [379, 447, 380, 448], 0.41, [295, 356, 296, 356]),
  row(30, 10, 2.67, [573, 676, 579, 683], 0.81, [445, 536, 447, 538]),
  row(40, 3, 1.07, [366, 435, 367, 436], 0.32, [285, 346, 285, 346]),
  row(40, 5, 1.78, [482, 573, 484, 576], 0.54, [376, 456, 376, 457]),
  row(40, 10, 3.56, [715, 850, 728, 865], 1.08, [557, 677, 561, 682]),
  row(50, 5, 2.23, [583, 697, 588, 703], 0.68, [455, 556, 456, 558]),
  row(50, 10, 4.45, [852, 1020, 875, 1050], 1.35, [667, 815, 674, 824]),
  row(60, 5, 2.67, [688, 826, 696, 836], 0.81, [533, 655, 536, 658]),
  row(60, 10, 5.34, [985, 1180, 1020, 1230], 1.62, [774, 951, 787, 966]),
  row(80, 5, 3.56, [885, 1070, 902, 1090], 1.08, [688, 851, 694, 858]),
  row(80, 10, 7.12, [1240, 1500, 1310, 1590], 2.16, [983, 1220, 1010, 1250]),
  row(100, 5, 4.45, [1080, 1300, 1110, 1340], 1.35, [846, 1050, 858, 1060]),
  row(100, 10, 8.9, [1490, 1810, 1600, 1940], 2.7, [1190, 1480, 1240, 1540]),
  row(120, 10, 10.68, [1740, 2110, 1890, 2300], 3.24, [1390, 1730, 1460, 1830]),
  row(160, 10, 14.24, [2220, 2700, 2470, 3010], 4.32, [1780, 2220, 1900, 2380]),
  row(200, 10, 17.8, [2690, 3290, 3040, 3720], 5.4, [2160, 2710, 2350, 2960]),
]

/** DIN reference conditions */
export const DIN_REF = { ambient: 35, barTemp: 65 } as const

/** DIN 43671 k2 correction factor grid (R2). null = no value in the published table. */
export const K2_GRID = {
  airTemps: [20, 25, 30, 35, 40, 45, 50, 55, 60],
  barTemps: [50, 55, 60, 65, 70, 75, 80, 85, 90, 100, 110, 120],
  values: [
    [1.0, 1.15, 1.2, 1.25, 1.35, 1.42, 1.48, 1.55, 1.62, 1.7, 1.8, 1.9],
    [0.95, 1.05, 1.1, 1.2, 1.25, 1.35, 1.4, 1.45, 1.55, 1.65, 1.75, 1.85],
    [0.8, 0.92, 1.0, 1.1, 1.15, 1.25, 1.32, 1.4, 1.45, 1.55, 1.7, 1.8],
    [0.7, 0.8, 0.9, 1.0, 1.1, 1.15, 1.25, 1.3, 1.4, 1.5, 1.6, 1.7],
    [0.55, 0.66, 0.8, 0.9, 1.0, 1.1, 1.15, 1.25, 1.3, 1.45, 1.55, 1.65],
    [0.4, 0.52, 0.65, 0.75, 0.9, 0.95, 1.05, 1.15, 1.25, 1.35, 1.5, 1.6],
    [0.3, 0.35, 0.5, 0.65, 0.8, 0.9, 1.0, 1.05, 1.15, 1.3, 1.4, 1.55],
    [null, null, 0.35, 0.55, 0.65, 0.75, 0.9, 0.95, 1.05, 1.2, 1.35, 1.45],
    [null, null, null, 0.3, 0.5, 0.65, 0.75, 0.85, 0.95, 1.1, 1.25, 1.4],
  ] as (number | null)[][],
}

/** Multi-bar rating ratios from DIN 43671 multi-bar data (10 mm bars, gap = t), R3 */
export const PARALLEL_TABLE: { widthMm: number; single: number; two: number; three: number }[] = [
  { widthMm: 40, single: 840, two: 1510, three: 2070 },
  { widthMm: 50, single: 1000, two: 1770, three: 2390 },
  { widthMm: 60, single: 1155, two: 2015, three: 2690 },
  { widthMm: 80, single: 1450, two: 2470, three: 3265 },
  { widthMm: 100, single: 1745, two: 2900, three: 3815 },
  { widthMm: 120, single: 2035, two: 3350, three: 4375 },
  { widthMm: 160, single: 2700, two: 4350, three: 5500 },
]

/** [E] 4-bar ratio relative to 3 bars — docx "3 bars ≈ 2.45×, 4 bars ≈ 3.0×" */
export const FOUR_BAR_RATIO = 3.0 / 2.45

/** [E] Orientation and enclosure defaults (R4) */
export const ORIENTATION_FACTOR = { edgewise: 1.0, flatwise: 0.8 } as const
export const ENCLOSURE_FACTOR = { open: 1.0, ventilated: 0.8, sealed: 0.7 } as const

export interface MaterialProps {
  label: string
  /** Ω·mm²/m at 20 °C */
  rho20: number
  /** 1/K */
  alpha: number
  /** kg/dm³ */
  density: number
  /** N/mm² (default 0.2 % proof stress) [E] */
  rp02: number
  /** Adiabatic constants (IEC 60949 / IEC 60364-5-54 Annex A) */
  K: number
  beta: number
  /** % IACS */
  iacs: number
}

export const MATERIALS: Record<'Cu' | 'Al1350' | 'Al6101', MaterialProps> = {
  Cu: { label: 'Copper ETP (C11000 / E-Cu)', rho20: 0.017241, alpha: 0.00393, density: 8.89, rp02: 250, K: 226, beta: 234.5, iacs: 100 },
  Al1350: { label: 'Aluminium 1350 (E-Al)', rho20: 0.02826, alpha: 0.00403, density: 2.7, rp02: 60, K: 148, beta: 228, iacs: 61 },
  Al6101: { label: 'Aluminium 6101-T61', rho20: 0.03025, alpha: 0.00403, density: 2.7, rp02: 103, K: 148, beta: 228, iacs: 57 },
}

/** [E] 6101-T61 rating relative to the DIN E-Al columns: √(57/61) */
export const AL6101_GRADE_FACTOR = Math.sqrt(57 / 61)

/** IEC 61439-1 Table 1 minimum clearance in air (mm) by rated impulse withstand voltage (kV), R12 */
export const IEC_CLEARANCE: Record<ImpulseVoltage, number> = { 2.5: 1.5, 4: 3.0, 6: 5.5, 8: 8.0, 12: 14.0 }

/** [E] UL 891 spacings (inches) between uninsulated live parts of opposite polarity, R12 */
export const UL_SPACING: { maxV: number; airIn: number; surfaceIn: number }[] = [
  { maxV: 150, airIn: 0.5, surfaceIn: 0.75 },
  { maxV: 300, airIn: 0.75, surfaceIn: 1.25 },
  { maxV: 600, airIn: 1.0, surfaceIn: 2.0 },
]

/** IEC 61439-1 Table 7 — peak factor n by rms short-circuit current (kA) */
export const PEAK_FACTOR_TABLE: { maxKA: number; n: number }[] = [
  { maxKA: 5, n: 1.5 },
  { maxKA: 10, n: 1.7 },
  { maxKA: 20, n: 2.0 },
  { maxKA: 50, n: 2.1 },
  { maxKA: Infinity, n: 2.2 },
]

/** Temperature-rise options (FR-005) */
export const TEMP_RISE_OPTIONS = {
  IEC: [
    { value: 35, label: '+35 K (to 70 °C at 35 °C ambient)' },
    { value: 55, label: '+55 K (to 90 °C at 35 °C ambient)' },
    { value: 70, label: '+70 K (to 105 °C, bare/plated joints)' },
  ],
  US: [
    { value: 30, label: '+30 °C rise (unplated bolted joints)' },
    { value: 50, label: '+50 °C rise (silver/tin-plated joints)' },
    { value: 65, label: '+65 °C rise (UL 891 over 40 °C ambient)' },
  ],
} as const

const INCH = 25.4

function fraction(x: number): string {
  const whole = Math.floor(x + 1e-9)
  const rem = x - whole
  const eighths = Math.round(rem * 8)
  if (eighths === 0) return `${whole}`
  if (eighths === 8) return `${whole + 1}`
  let num = eighths
  let den = 8
  while (num % 2 === 0) {
    num /= 2
    den /= 2
  }
  return whole > 0 ? `${whole}-${num}/${den}` : `${num}/${den}`
}

/** Inch label like 3" × 3/8" (width × thickness) */
export function inchLabel(widthMm: number, thicknessMm: number): string {
  return `${fraction(widthMm / INCH)}" × ${fraction(thicknessMm / INCH)}"`
}

export const METRIC_CATALOGUE: BarSize[] = DIN_TABLE.map((r) => ({
  id: `m-${r.widthMm}x${r.thicknessMm}`,
  system: 'metric',
  widthMm: r.widthMm,
  thicknessMm: r.thicknessMm,
  label: `${r.widthMm} × ${r.thicknessMm} mm`,
  labelImperial: inchLabel(r.widthMm, r.thicknessMm),
  areaMm2: r.widthMm * r.thicknessMm,
  dinRow: r,
}))

/** US imperial catalogue (R6): thickness (in) × widths (in) */
const IMPERIAL_SPEC: [number, number[]][] = [
  [0.125, [0.5, 0.75, 1, 1.5]],
  [0.25, [1, 1.5, 2, 3, 4, 5, 6]],
  [0.375, [2, 3, 4, 5, 6]],
  [0.5, [2, 3, 4, 5, 6, 8]],
]

export const IMPERIAL_CATALOGUE: BarSize[] = IMPERIAL_SPEC.flatMap(([t, widths]) =>
  widths.map((w) => {
    const widthMm = w * INCH
    const thicknessMm = t * INCH
    return {
      id: `i-${w}x${t}`,
      system: 'imperial' as const,
      widthMm,
      thicknessMm,
      label: `${widthMm.toFixed(1)} × ${thicknessMm.toFixed(2)} mm`,
      labelImperial: inchLabel(widthMm, thicknessMm),
      areaMm2: widthMm * thicknessMm,
    }
  }),
)

export const DIN_MAX_THICKNESS_MM = 10
export const DIN_MAX_WIDTH_MM = 200
