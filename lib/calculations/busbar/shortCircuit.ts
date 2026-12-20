/**
 * Short-circuit withstand (contract §4; research R8, R9).
 * Thermal: IEC 60865-1 thermal equivalent current I_th = I_k·√(m + n), S_min = I_th·√T_k / k,
 *          k = K·√ln((θf + β)/(θi + β)) (IEC 60949 / IEC 60364-5-54 Annex A constants).
 * Mechanical: IEC 60865-1 — F′ = (μ0/2π)·(√3/2)·i_p²/a_m, σ = V_σ·β·F′·l²/(8Z) ≤ q·Rp0.2.
 */
import type { Arrangement, BusbarInput, BusbarMaterial, ShortCircuitResult } from '@/types/busbar'
import { MATERIALS, PEAK_FACTOR_TABLE } from '@/lib/standards/busbarData'
import { EPS } from './ampacity'

/** μ0 / 2π (N/A²) */
const MU0_2PI = 2e-7

/** IEC 60909-0 peak factor κ from X/R */
export function kappaFromXR(xr: number): number {
  return 1.02 + 0.98 * Math.exp(-3 / xr)
}

/** IEC 61439-1 Table 7 peak factor n by rms short-circuit current (kA) */
export function peakFactorFromTable(kA: number): number {
  for (const row of PEAK_FACTOR_TABLE) if (kA <= row.maxKA + EPS) return row.n
  return PEAK_FACTOR_TABLE[PEAK_FACTOR_TABLE.length - 1].n
}

/** Peak current (kA) and the equivalent κ (= i_p / (√2·I_k)) */
export function peakCurrentKA(input: BusbarInput): { ipKA: number; kappa: number } {
  const ik = input.faultCurrent ?? 0
  if (input.currentType === 'DC') {
    const n = input.peakMethod === 'factor' ? input.peakFactor : 1
    return { ipKA: n * ik, kappa: n / Math.SQRT2 }
  }
  if (input.peakMethod === 'xr') {
    const kappa = kappaFromXR(input.xrRatio)
    return { ipKA: kappa * Math.SQRT2 * ik, kappa }
  }
  const n = input.peakMethod === 'factor' ? input.peakFactor : peakFactorFromTable(ik)
  return { ipKA: n * ik, kappa: n / Math.SQRT2 }
}

/** IEC 60865-1 Annex A: DC-component heat factor m */
export function mFactor(kappa: number, f: number, tk: number): number {
  if (kappa <= 1 + EPS) return 0
  const l = Math.log(kappa - 1)
  return (Math.exp(4 * f * tk * l) - 1) / (2 * f * tk * l)
}

function materialProps(material: BusbarMaterial, grade: '1350' | '6101' = '6101') {
  return material === 'Cu' ? MATERIALS.Cu : grade === '1350' ? MATERIALS.Al1350 : MATERIALS.Al6101
}

/** Adiabatic k (A·√s/mm²) */
export function adiabaticK(material: BusbarMaterial, thetaI: number, thetaF: number): number {
  const p = material === 'Cu' ? MATERIALS.Cu : MATERIALS.Al6101
  return p.K * Math.sqrt(Math.log((thetaF + p.beta) / (thetaI + p.beta)))
}

export function thermalCheck(arrangement: Arrangement, input: BusbarInput, thetaI: number) {
  const ik = input.faultCurrent ?? 0
  const { kappa } = peakCurrentKA(input)
  const m = input.currentType === 'AC' ? mFactor(kappa, input.frequency, input.faultDuration) : 0
  const n = 1
  const ithKA = ik * Math.sqrt(m + n)
  const thetaF = input.finalScTemp
  const kFactor = adiabaticK(input.material, thetaI, thetaF)
  const sMinMm2 = (ithKA * 1000 * Math.sqrt(input.faultDuration)) / kFactor
  return { m, n, ithKA, kFactor, thetaF, sMinMm2, pass: arrangement.totalAreaMm2 >= sMinMm2 - EPS }
}

export function mechanicalCheck(arrangement: Arrangement, input: BusbarInput) {
  const { ipKA } = peakCurrentKA(input)
  const ip = ipKA * 1000
  const a = input.phaseSpacing / 1000
  const threePhase = input.phaseConfig !== '1P' && input.currentType === 'AC'
  const forcePerM = (MU0_2PI * (threePhase ? Math.sqrt(3) / 2 : 1) * ip * ip) / a
  const { size, n } = arrangement
  const zMm3 = (n * size.widthMm * size.thicknessMm ** 2) / 6
  const z = zMm3 * 1e-9
  const beta = input.beamType === 'continuous' ? 0.73 : 1.0
  const vSigma = 1
  const l = input.supportSpan / 1000
  const stress = (vSigma * beta * forcePerM * l * l) / (8 * z) / 1e6
  const rp = input.yieldStrength ?? materialProps(input.material, input.alGrade).rp02
  const permissibleStress = input.plasticFactor * rp
  const maxSpanMm = forcePerM > 0 ? Math.sqrt((8 * z * permissibleStress * 1e6) / (vSigma * beta * forcePerM)) * 1000 : Infinity
  return { ipKA, forcePerM, zMm3, stress, permissibleStress, maxSpanMm, pass: stress <= permissibleStress + EPS }
}

export function shortCircuitCheck(arrangement: Arrangement, input: BusbarInput, thetaI: number): ShortCircuitResult {
  const th = thermalCheck(arrangement, input, thetaI)
  const me = mechanicalCheck(arrangement, input)
  const { kappa } = peakCurrentKA(input)
  return {
    checked: true,
    ipKA: me.ipKA,
    kappa,
    m: th.m,
    n: th.n,
    ithKA: th.ithKA,
    kFactor: th.kFactor,
    thetaI,
    thetaF: th.thetaF,
    sMinMm2: th.sMinMm2,
    thermalPass: th.pass,
    forcePerM: me.forcePerM,
    zMm3: me.zMm3,
    stress: me.stress,
    permissibleStress: me.permissibleStress,
    maxSpanMm: me.maxSpanMm,
    mechanicalPass: me.pass,
  }
}
