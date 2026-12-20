/**
 * Auxiliary results (contract §5; research R2, R10, R11): actual ΔT, R_dc/R_ac, X_L, losses,
 * voltage drop, neutral and PE bars, density check.
 */
import type {
  AmpacityResult, Arrangement, AuxiliaryResult, BarSize, BusbarInput, NeutralResult, PeResult,
} from '@/types/busbar'
import { MATERIALS } from '@/lib/standards/busbarData'
import { EPS, baseRating, barTempForK2, effectiveTemps, k2 } from './ampacity'
import { catalogueFor, densityCheck, recommend } from './sizing'
import { adiabaticK, thermalCheck } from './shortCircuit'

/** Operating bar temperature at Ib by inverting k2 along the ambient row (FR-025). */
export function actualTemperature(rating: AmpacityResult, input: BusbarInput) {
  const { air, bar: permissibleBar } = effectiveTemps(input)
  const permissible = k2(air, permissibleBar)
  const required = permissible * (input.designCurrent / rating.deratedRating)
  const { bar, belowTable } = barTempForK2(air, required)
  // When ambient < 20 °C is evaluated on the 20 °C row, report the rise relative to that row
  const thetaOp = bar - air + input.ambient
  return { thetaOp, deltaTActual: thetaOp - input.ambient, belowTable }
}

function material(input: BusbarInput) {
  return input.material === 'Cu' ? MATERIALS.Cu : input.alGrade === '1350' ? MATERIALS.Al1350 : MATERIALS.Al6101
}

/** R_dc at θ (Ω/m per phase) and R_ac/R_dc from the DIN DC/AC column ratio (R11). */
export function resistance(arrangement: Arrangement, input: BusbarInput, theta: number) {
  const m = material(input)
  const rdc = (m.rho20 * (1 + m.alpha * (theta - 20))) / arrangement.totalAreaMm2
  let racRatio = 1
  if (input.currentType === 'AC') {
    const acCol = input.finish === 'painted' ? 'acPaint' : 'acBare'
    const dcCol = input.finish === 'painted' ? 'dcPaint' : 'dcBare'
    const iac = baseRating(arrangement.size, input.material, acCol).value
    const idc = baseRating(arrangement.size, input.material, dcCol).value
    racRatio = (idc / iac) ** 2
  }
  return { rdc, racRatio, rac: rdc * racRatio }
}

/** Inductive reactance per phase (Ω/m): X = 2πf·2e-7·ln(GMD/GMR), GMR ≈ 0.2235(w + T_pack). */
export function reactance(arrangement: Arrangement, input: BusbarInput): number {
  if (input.currentType === 'DC') return 0
  const a = input.phaseSpacing / 1000
  const gmd = input.phaseConfig === '1P' ? a : a * Math.cbrt(2)
  const gmr = (0.2235 * (arrangement.size.widthMm + arrangement.packThicknessMm)) / 1000
  return 2 * Math.PI * input.frequency * 2e-7 * Math.log(gmd / gmr)
}

export function voltageDrop(input: BusbarInput, rac: number, x: number) {
  const I = input.designCurrent
  const L = input.runLength
  const cos = input.powerFactor
  const sin = Math.sqrt(Math.max(0, 1 - cos * cos))
  let dv: number
  if (input.currentType === 'DC') dv = 2 * I * L * rac
  else if (input.phaseConfig === '1P') dv = 2 * I * L * (rac * cos + x * sin)
  else dv = Math.sqrt(3) * I * L * (rac * cos + x * sin)
  return { voltageDropV: dv, voltageDropPct: (dv / input.systemVoltage) * 100 }
}

export function losses(input: BusbarInput, rac: number) {
  const conductors = input.currentType === 'DC' || input.phaseConfig === '1P' ? 2 : 3
  const lossWPerM = input.designCurrent ** 2 * rac
  return { conductors, lossWPerM, lossTotalW: conductors * lossWPerM * input.runLength }
}

/** Neutral bar (FR-014): 100 % = phase arrangement; 50 % / 200 % sized for Ib × pct. */
export function sizeNeutral(input: BusbarInput, phase: AmpacityResult): NeutralResult | null {
  if (input.phaseConfig !== '3P+N') return null
  const current = (input.designCurrent * input.neutralPct) / 100
  if (input.neutralPct === 100) return { current, pct: 100, rating: { ...phase } }
  let rating: AmpacityResult | null = null
  try {
    rating = recommend({ ...input, designCurrent: current })
  } catch {
    rating = null
  }
  return { current, pct: input.neutralPct, rating }
}

/** IEC 60364-5-54 Table 54.2 minimum protective conductor for phase cross-section S (mm²) */
export function table54_2(phaseMm2: number): number {
  if (phaseMm2 <= 16 + EPS) return phaseMm2
  if (phaseMm2 <= 35 + EPS) return 16
  return phaseMm2 / 2
}

/** PE bar (FR-014): max(adiabatic I_th·√t/k [θi = ambient, θf = 200 °C], Table 54.2); smallest single bar. */
export function sizePE(input: BusbarInput, phase: Arrangement): PeResult {
  let adiabaticMm2: number | null = null
  if (input.faultCurrent) {
    const th = thermalCheck(phase, input, input.ambient)
    const k = adiabaticK(input.material, input.ambient, 200)
    adiabaticMm2 = (th.ithKA * 1000 * Math.sqrt(input.faultDuration)) / k
  }
  const tableMm2 = table54_2(phase.totalAreaMm2)
  const sMinMm2 = Math.max(adiabaticMm2 ?? 0, tableMm2)
  const sorted: BarSize[] = [...catalogueFor(input.standard)].sort((a, b) =>
    Math.abs(a.areaMm2 - b.areaMm2) > EPS ? a.areaMm2 - b.areaMm2 : a.widthMm - b.widthMm,
  )
  const size = sorted.find((s) => s.areaMm2 >= sMinMm2 - EPS) ?? null
  return {
    sMinMm2,
    adiabaticMm2,
    tableMm2,
    governedBy: adiabaticMm2 !== null && adiabaticMm2 > tableMm2 ? 'adiabatic' : 'table54.2',
    size,
  }
}

export function auxiliaryResults(input: BusbarInput, rating: AmpacityResult): AuxiliaryResult {
  const arr = rating.arrangement
  const t = actualTemperature(rating, input)
  const r = resistance(arr, input, t.thetaOp)
  const x = reactance(arr, input)
  const vd = voltageDrop(input, r.rac, x)
  const ls = losses(input, r.rac)
  return {
    neutral: sizeNeutral(input, rating),
    pe: sizePE(input, arr),
    thetaOp: t.thetaOp,
    deltaTActual: t.deltaTActual,
    deltaTBelowTable: t.belowTable,
    rdcOhmPerM: r.rdc,
    racRatio: r.racRatio,
    racOhmPerM: r.rac,
    xOhmPerM: x,
    lossWPerM: ls.lossWPerM,
    lossTotalW: ls.lossTotalW,
    conductors: ls.conductors,
    voltageDropV: vd.voltageDropV,
    voltageDropPct: vd.voltageDropPct,
    density: input.densityCheck ? densityCheck(arr, input.designCurrent, input.material, input.alDensityLimit) : null,
  }
}
