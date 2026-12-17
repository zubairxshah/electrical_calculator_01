/**
 * Busbar continuous rating (contract §2).
 * I_derated = I_base × K_temp × K_enclosure × K_orientation × K_parallel × K_finish × K_frequency × K_altitude (× K_grade)
 * Data and method: specs/016-busbar-sizing/research.md R1–R6.
 */
import type {
  AmpacityResult, Arrangement, BarSize, BusbarInput, BusbarMaterial, BusbarStandard, CorrectionFactor, RatingColumns,
} from '@/types/busbar'
import {
  AL6101_GRADE_FACTOR, DIN_MAX_THICKNESS_MM, DIN_MAX_WIDTH_MM, DIN_TABLE, ENCLOSURE_FACTOR, FOUR_BAR_RATIO, K2_GRID,
  ORIENTATION_FACTOR, PARALLEL_TABLE,
} from '@/lib/standards/busbarData'

export const EPS = 1e-9
type Column = keyof RatingColumns

export class BusbarRangeError extends RangeError {
  code: 'K2_RANGE'
  constructor(message: string) {
    super(message)
    this.code = 'K2_RANGE'
  }
}

/** Bracket x in an ascending grid → [i0, i1, weight of i1]. Exact grid points return i0 === i1. */
function bracket(grid: number[], x: number): [number, number, number] | null {
  if (x < grid[0] - EPS || x > grid[grid.length - 1] + EPS) return null
  for (let i = 0; i < grid.length; i++) {
    if (Math.abs(grid[i] - x) <= EPS) return [i, i, 0]
  }
  for (let i = 0; i < grid.length - 1; i++) {
    if (x > grid[i] && x < grid[i + 1]) return [i, i + 1, (x - grid[i]) / (grid[i + 1] - grid[i])]
  }
  return null
}

/** DIN 43671 correction factor k2(air, bar) — bilinear; air < 20 °C clamps to 20 °C (conservative). */
export function k2(air: number, bar: number): number {
  const a = Math.max(air, K2_GRID.airTemps[0])
  const ai = bracket(K2_GRID.airTemps, a)
  const bi = bracket(K2_GRID.barTemps, bar)
  if (!ai || !bi) {
    throw new BusbarRangeError(
      `Outside the DIN 43671 k2 range (air 20–60 °C, bar 50–120 °C): air ${air} °C, bar ${bar.toFixed(1)} °C`,
    )
  }
  const [a0, a1, wa] = ai
  const [b0, b1, wb] = bi
  const cell = (i: number, j: number): number => {
    const v = K2_GRID.values[i][j]
    if (v === null) {
      throw new BusbarRangeError(
        `DIN 43671 gives no k2 for air ${K2_GRID.airTemps[i]} °C at bar ${K2_GRID.barTemps[j]} °C — raise the permissible temperature or lower the ambient`,
      )
    }
    return v
  }
  const row = (i: number) => (b0 === b1 ? cell(i, b0) : cell(i, b0) * (1 - wb) + cell(i, b1) * wb)
  return a0 === a1 ? row(a0) : row(a0) * (1 - wa) + row(a1) * wa
}

/** Inverse of k2 along an air-temperature row: the bar temperature that gives the required k2. */
export function barTempForK2(air: number, required: number): { bar: number; belowTable: boolean } {
  const bars = K2_GRID.barTemps
  const pts: { bar: number; k: number }[] = []
  for (const bar of bars) {
    try {
      pts.push({ bar, k: k2(air, bar) })
    } catch {
      // skip blank cells at the low end of hot rows
    }
  }
  if (pts.length === 0) throw new BusbarRangeError(`No k2 values for air ${air} °C`)
  if (required <= pts[0].k + EPS) return { bar: pts[0].bar, belowTable: required < pts[0].k - EPS }
  for (let i = 0; i < pts.length - 1; i++) {
    if (required <= pts[i + 1].k + EPS) {
      const w = (required - pts[i].k) / (pts[i + 1].k - pts[i].k)
      return { bar: pts[i].bar + w * (pts[i + 1].bar - pts[i].bar), belowTable: false }
    }
  }
  return { bar: pts[pts.length - 1].bar, belowTable: false }
}

/** Least-squares fit ln I = c + a ln A + b ln p over the DIN rows (R6) — memoised per column. */
const fitCache = new Map<string, { c: number; a: number; b: number }>()
export function fitCoefficients(material: BusbarMaterial, column: Column): { c: number; a: number; b: number } {
  const key = `${material}-${column}`
  const hit = fitCache.get(key)
  if (hit) return hit
  // Normal equations for 3 parameters
  const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  const v = [0, 0, 0]
  for (const r of DIN_TABLE) {
    const x = [1, Math.log(r.widthMm * r.thicknessMm), Math.log(2 * (r.widthMm + r.thicknessMm))]
    const y = Math.log((material === 'Cu' ? r.cu : r.al)[column])
    for (let i = 0; i < 3; i++) {
      v[i] += x[i] * y
      for (let j = 0; j < 3; j++) M[i][j] += x[i] * x[j]
    }
  }
  const sol = solve3(M, v)
  const out = { c: sol[0], a: sol[1], b: sol[2] }
  fitCache.set(key, out)
  return out
}

function solve3(A: number[][], b: number[]): number[] {
  const m = A.map((r, i) => [...r, b[i]])
  for (let col = 0; col < 3; col++) {
    let piv = col
    for (let r = col + 1; r < 3; r++) if (Math.abs(m[r][col]) > Math.abs(m[piv][col])) piv = r
    ;[m[col], m[piv]] = [m[piv], m[col]]
    for (let r = 0; r < 3; r++) {
      if (r === col) continue
      const f = m[r][col] / m[col][col]
      for (let k = col; k < 4; k++) m[r][k] -= f * m[col][k]
    }
  }
  return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]]
}

/** Base rating for one bar at DIN reference conditions (35 °C air, 65 °C bar). */
export function baseRating(
  size: BarSize, material: BusbarMaterial, column: Column,
): { value: number; source: 'DIN table' | 'DIN fit'; extrapolated: boolean } {
  if (size.dinRow) {
    return { value: (material === 'Cu' ? size.dinRow.cu : size.dinRow.al)[column], source: 'DIN table', extrapolated: false }
  }
  const f = fitCoefficients(material, column)
  const A = size.widthMm * size.thicknessMm
  const p = 2 * (size.widthMm + size.thicknessMm)
  return {
    value: Math.exp(f.c + f.a * Math.log(A) + f.b * Math.log(p)),
    source: 'DIN fit',
    extrapolated: size.thicknessMm > DIN_MAX_THICKNESS_MM + EPS || size.widthMm > DIN_MAX_WIDTH_MM + EPS,
  }
}

/** Multi-bar ratio (R3): width-interpolated DIN data; 4 bars extrapolated [E]. */
export function kParallel(n: number, widthMm: number): number {
  if (n <= 1) return 1
  const t = PARALLEL_TABLE
  const w = Math.min(Math.max(widthMm, t[0].widthMm), t[t.length - 1].widthMm)
  let k2v = t[t.length - 1].two / t[t.length - 1].single
  let k3v = t[t.length - 1].three / t[t.length - 1].single
  for (let i = 0; i < t.length - 1; i++) {
    if (w >= t[i].widthMm - EPS && w <= t[i + 1].widthMm + EPS) {
      const f = (w - t[i].widthMm) / (t[i + 1].widthMm - t[i].widthMm)
      const a2 = t[i].two / t[i].single
      const b2 = t[i + 1].two / t[i + 1].single
      const a3 = t[i].three / t[i].single
      const b3 = t[i + 1].three / t[i + 1].single
      k2v = a2 + f * (b2 - a2)
      k3v = a3 + f * (b3 - a3)
      break
    }
  }
  if (n === 2) return k2v
  if (n === 3) return k3v
  return k3v * FOUR_BAR_RATIO
}

/** Altitude factor (R5): −2 % per 1000 m above 1000 m (US) / 2000 m (IEC). */
export function kAltitude(altitude: number, standard: BusbarStandard): number {
  const h0 = standard === 'US' ? 1000 : 2000
  return 1 - (0.02 * Math.max(0, altitude - h0)) / 1000
}

/** k2 evaluation temperatures: ambient below 20 °C is raised to 20 °C keeping the same rise (conservative). */
export function effectiveTemps(input: Pick<BusbarInput, 'ambient' | 'tempRise'>): { air: number; bar: number } {
  const air = Math.max(input.ambient, K2_GRID.airTemps[0])
  return { air, bar: air + input.tempRise }
}

export function makeArrangement(size: BarSize, n: 1 | 2 | 3 | 4): Arrangement {
  return {
    size,
    n,
    totalAreaMm2: n * size.areaMm2,
    packThicknessMm: n * size.thicknessMm + (n - 1) * size.thicknessMm,
  }
}

const DIN_REF_TEXT = 'DIN 43671 / 43670'

/** Full derated rating of an arrangement under the given input. Throws BusbarRangeError outside k2 range. */
export function ratingFor(arrangement: Arrangement, input: BusbarInput): AmpacityResult {
  const { size, n } = arrangement
  const ac = input.currentType === 'AC'
  const baseCol: Column = 'acBare'
  const base = baseRating(size, input.material, baseCol)
  const finishCol: Column = input.finish === 'painted' ? 'acPaint' : 'acBare'
  const freqCol: Column = input.finish === 'painted' ? 'dcPaint' : 'dcBare'
  const finishVal = baseRating(size, input.material, finishCol).value
  const kFinish = finishVal / base.value
  const kFrequency = ac ? 1 : baseRating(size, input.material, freqCol).value / finishVal

  const { air, bar: barTemp } = effectiveTemps(input)
  const kTemp = k2(air, barTemp)
  const kPar = kParallel(n, size.widthMm)

  const encOverride = input.factorOverrides.enclosure
  const kEnc = encOverride ?? ENCLOSURE_FACTOR[input.enclosure]
  const oriOverride = input.factorOverrides.orientation
  const kOri = oriOverride ?? ORIENTATION_FACTOR[input.orientation]
  const kAlt = kAltitude(input.altitude, input.standard)

  const factors: CorrectionFactor[] = [
    {
      key: 'temp',
      label: 'K_temp (ambient / bar temperature)',
      value: kTemp,
      basis: `${input.ambient} °C ambient, ${input.ambient + input.tempRise} °C bar (+${input.tempRise} K)${input.ambient < 20 ? ` — evaluated at 20 °C air / ${barTemp} °C bar (conservative)` : ''}`,
      reference: 'DIN 43671 correction factor k2',
      engineeringDefault: false,
    },
    {
      key: 'enclosure',
      label: 'K_enclosure',
      value: kEnc,
      basis: encOverride != null ? `user override (${input.enclosure})` : input.enclosure === 'open' ? 'open air / free-standing' : input.enclosure === 'ventilated' ? 'ventilated enclosure' : 'non-ventilated / IP54+',
      reference: 'Engineering default — verify by IEC TR 60890 / type test',
      engineeringDefault: input.enclosure !== 'open' || encOverride != null,
    },
    {
      key: 'orientation',
      label: 'K_orientation',
      value: kOri,
      basis: oriOverride != null ? `user override (${input.orientation})` : input.orientation === 'edgewise' ? 'edge-mounted (vertical width)' : 'flat-mounted (horizontal width)',
      reference: input.orientation === 'edgewise' && oriOverride == null ? `${DIN_REF_TEXT} (vertical bar basis)` : 'Engineering default — DIN basis is edgewise',
      engineeringDefault: input.orientation !== 'edgewise' || oriOverride != null,
    },
    {
      key: 'parallel',
      label: 'K_parallel (bars per phase)',
      value: kPar,
      basis: `${n} bar${n > 1 ? 's' : ''} per phase, gap = t, width ${size.widthMm.toFixed(1)} mm`,
      reference: n === 4 ? 'DIN 43671 multi-bar data, 4-bar extrapolated' : `${DIN_REF_TEXT} multi-bar data`,
      engineeringDefault: n === 4,
    },
    {
      key: 'finish',
      label: 'K_finish (emissivity)',
      value: kFinish,
      basis: input.finish === 'painted' ? 'painted / matte (ε ≈ 0.9)' : 'bare, partly oxidised (ε ≈ 0.35–0.4)',
      reference: `${DIN_REF_TEXT} painted ÷ uncoated column`,
      engineeringDefault: false,
    },
    {
      key: 'frequency',
      label: 'K_frequency (skin effect)',
      value: kFrequency,
      basis: ac ? `AC ${input.frequency} Hz (table valid to 60 Hz)` : 'DC (no skin effect)',
      reference: `${DIN_REF_TEXT} ${ac ? 'AC column' : 'DC ÷ AC column'}`,
      engineeringDefault: false,
    },
    {
      key: 'altitude',
      label: 'K_altitude',
      value: kAlt,
      basis: `${input.altitude} m (derate above ${input.standard === 'US' ? 1000 : 2000} m)`,
      reference: 'ANSI C37.20.1 altitude correction (≈ 2 % / 1000 m)',
      engineeringDefault: false,
    },
  ]
  if (input.material === 'Al' && input.alGrade === '6101') {
    factors.push({
      key: 'grade',
      label: 'K_grade (Al 6101-T61)',
      value: AL6101_GRADE_FACTOR,
      basis: '57 % IACS vs 61 % IACS E-Al table basis',
      reference: 'I ∝ 1/√ρ at equal dissipation',
      engineeringDefault: true,
    })
  }

  const product = factors.reduce((p, f) => p * f.value, 1)
  const derated = base.value * product
  return {
    arrangement,
    baseRating: base.value,
    factors,
    deratedRating: derated,
    utilisation: input.designCurrent / derated,
    pass: derated >= input.designCurrent - EPS,
    ratingSource: base.source,
    extrapolated: base.extrapolated,
  }
}
