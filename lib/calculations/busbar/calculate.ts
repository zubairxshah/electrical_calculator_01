/**
 * Busbar orchestrator (contract §7): ampacity sizing → short-circuit upsizing → auxiliary results →
 * clearance → alerts. Pure and deterministic.
 */
import type {
  AmpacityResult, ArrangementOverride, BusbarAlert, BusbarInput, BusbarResult, MaterialComparison, ShortCircuitResult,
} from '@/types/busbar'
import { BusbarRangeError, makeArrangement, ratingFor } from './ampacity'
import { catalogueFor, recommend } from './sizing'
import { shortCircuitCheck } from './shortCircuit'
import { auxiliaryResults } from './auxiliary'
import { clearanceCheck } from './clearance'

const NOT_CHECKED: ShortCircuitResult = {
  checked: false, ipKA: 0, kappa: 0, m: 0, n: 0, ithKA: 0, kFactor: 0, thetaI: 0, thetaF: 0, sMinMm2: 0,
  thermalPass: true, forcePerM: 0, zMm3: 0, stress: 0, permissibleStress: 0, maxSpanMm: 0, mechanicalPass: true,
}

function scFor(r: AmpacityResult, input: BusbarInput): ShortCircuitResult {
  if (!input.faultCurrent) return NOT_CHECKED
  return shortCircuitCheck(r.arrangement, input, input.ambient + input.tempRise)
}

function emptyResult(input: BusbarInput, alerts: BusbarAlert[], alternatives: string[] = []): BusbarResult {
  return {
    input, recommended: null, thermalOnly: null, upsized: [], isOverride: false, shortCircuit: null,
    auxiliary: null, clearance: null, alerts, noSolution: true, alternatives,
  }
}

function alternativesFor(input: BusbarInput): string[] {
  const out: string[] = []
  if (input.barsPerPhase !== 'auto' && input.barsPerPhase < 4) out.push('Allow more bars per phase (up to 4)')
  if (input.material === 'Al') out.push('Use copper instead of aluminium')
  if (input.finish === 'bare') out.push('Use painted / matte-black bars (higher emissivity)')
  if (input.enclosure !== 'open') out.push('Improve enclosure ventilation')
  if (input.orientation === 'flatwise') out.push('Mount bars edgewise (vertical width)')
  if (input.faultCurrent) {
    out.push('Reduce the insulator support span')
    if (input.plasticFactor === 1) out.push('Apply the IEC 60865-1 plastic factor q = 1.5 if the bar may deform slightly')
    out.push('Increase the phase spacing to reduce electrodynamic force')
  }
  out.push('Split the load over two busbar systems or use a prefabricated busway')
  return out
}

export function calculateBusbar(input: BusbarInput, override: ArrangementOverride | null = null): BusbarResult {
  const alerts: BusbarAlert[] = []
  let thermalOnly: AmpacityResult | null
  try {
    thermalOnly = recommend(input)
  } catch (e) {
    if (e instanceof BusbarRangeError) {
      return emptyResult(input, [{ severity: 'error', code: 'NO_SOLUTION', message: e.message, reference: 'DIN 43671 k2' }])
    }
    throw e
  }

  const scPredicate = (r: AmpacityResult) => {
    const sc = scFor(r, input)
    return sc.thermalPass && sc.mechanicalPass
  }

  let recommended: AmpacityResult | null = input.faultCurrent ? recommend(input, scPredicate) : thermalOnly
  const upsized: ('thermal' | 'mechanical')[] = []
  if (input.faultCurrent && thermalOnly) {
    const sc0 = scFor(thermalOnly, input)
    if (!sc0.thermalPass) upsized.push('thermal')
    if (!sc0.mechanicalPass) upsized.push('mechanical')
  }

  let isOverride = false
  if (override) {
    const size = catalogueFor(input.standard).find((s) => s.id === override.sizeId)
    if (size) {
      recommended = ratingFor(makeArrangement(size, override.n), input)
      isOverride = true
    }
  }

  if (!recommended) {
    const alt = alternativesFor(input)
    const reason = thermalOnly
      ? `No standard arrangement passes the short-circuit withstand at a ${input.supportSpan} mm support span.`
      : `No standard arrangement (up to ${input.barsPerPhase === 'auto' ? 4 : input.barsPerPhase} bars per phase) carries ${input.designCurrent} A under these conditions.`
    const res = emptyResult(input, [{ severity: 'error', code: 'NO_SOLUTION', message: reason }], alt)
    res.thermalOnly = thermalOnly
    res.upsized = upsized
    if (thermalOnly) res.shortCircuit = scFor(thermalOnly, input)
    return res
  }

  const shortCircuit = scFor(recommended, input)
  const auxiliary = auxiliaryResults(input, recommended)
  const clearance = clearanceCheck(input, recommended.arrangement.packThicknessMm)
  const arr = recommended.arrangement

  // ── Alerts ────────────────────────────────────────────────────────────────
  if (isOverride && (!recommended.pass || !shortCircuit.thermalPass || !shortCircuit.mechanicalPass)) {
    const fails = [
      !recommended.pass && `ampacity (${recommended.deratedRating.toFixed(0)} A < ${input.designCurrent} A)`,
      !shortCircuit.thermalPass && `short-circuit thermal (S_min ${shortCircuit.sMinMm2.toFixed(0)} mm²)`,
      !shortCircuit.mechanicalPass && `short-circuit mechanical (max span ${shortCircuit.maxSpanMm.toFixed(0)} mm)`,
    ].filter(Boolean)
    alerts.push({ severity: 'error', code: 'OVERRIDE_FAILS', message: `The selected arrangement fails: ${fails.join(', ')}.` })
  }
  if (!isOverride && upsized.includes('thermal')) {
    alerts.push({ severity: 'warning', code: 'UPSIZED_SC_THERMAL', message: 'Upsized due to Short-Circuit Thermal Withstand.', reference: 'IEC 60865-1 §5 (adiabatic)' })
  }
  if (!isOverride && upsized.includes('mechanical')) {
    alerts.push({
      severity: 'warning', code: 'UPSIZED_SC_MECH',
      message: `Upsized due to Short-Circuit Mechanical Withstand. Alternatively keep ${thermalOnly?.arrangement.n} × ${thermalOnly?.arrangement.size.label} and reduce the support span to ≤ ${thermalOnly ? scFor(thermalOnly, input).maxSpanMm.toFixed(0) : '—'} mm.`,
      reference: 'IEC 60865-1 §4',
    })
  }
  const finalTemp = input.ambient + input.tempRise
  if (finalTemp > 105) {
    alerts.push({ severity: 'warning', code: 'TEMP_OVER_105', message: `Permissible bar temperature ${finalTemp} °C exceeds 105 °C — check insulators, supports and connected devices.`, reference: 'IEC 61439-1 Table 6' })
  }
  if (!clearance.pass) {
    alerts.push({ severity: 'warning', code: 'CLEARANCE', message: `Gap between phase packs ${clearance.actualGapMm.toFixed(1)} mm is below the minimum clearance ${clearance.phaseToPhaseMm.toFixed(1)} mm.`, reference: clearance.basis })
  }
  if (auxiliary.voltageDropPct > 1) {
    alerts.push({ severity: 'warning', code: 'VD_OVER_1', message: `Voltage drop ${auxiliary.voltageDropPct.toFixed(2)} % exceeds 1 % over ${input.runLength} m.` })
  }
  if (auxiliary.density && !auxiliary.density.pass) {
    alerts.push({ severity: 'warning', code: 'DENSITY', message: `Current density ${auxiliary.density.aPerIn2.toFixed(0)} A/in² exceeds the conventional ${auxiliary.density.limit} A/in² limit — the size passes the UL 891 temperature-rise basis but not the density rule.`, reference: 'NEC 366.23(A)' })
  }
  if (input.phaseSpacing < 2 * arr.packThicknessMm) {
    alerts.push({ severity: 'warning', code: 'SPACING_SMALL', message: 'Phase spacing is less than twice the pack thickness — the k12 = 1 force assumption is less conservative here.', reference: 'IEC 60865-1 Fig. 1' })
  }
  if (input.ambient < 20) {
    alerts.push({ severity: 'info', code: 'AMBIENT_CLAMPED', message: 'Ambient below 20 °C: k2 taken at 20 °C (conservative).', reference: 'DIN 43671' })
  }
  const kAlt = recommended.factors.find((f) => f.key === 'altitude')?.value ?? 1
  if (kAlt < 1) {
    alerts.push({ severity: 'info', code: 'ALTITUDE', message: `Altitude factor ${kAlt.toFixed(3)} applied.`, reference: 'ANSI C37.20.1' })
  }
  if (recommended.extrapolated) {
    alerts.push({ severity: 'info', code: 'EXTRAPOLATED', message: 'Rating estimated from the DIN 43671 fit beyond the table thickness (10 mm).' })
  }
  if (arr.n === 4) {
    alerts.push({ severity: 'info', code: 'FOUR_BARS', message: '4-bar factor is extrapolated from 3-bar data — verify with the manufacturer.' })
  }
  if (arr.n > 1 && input.currentType === 'AC') {
    alerts.push({ severity: 'info', code: 'MULTI_BAR_LOSSES', message: 'Losses and voltage drop for parallel AC bars exclude extra proximity loss between sub-conductors.' })
  }
  if (input.material === 'Al') {
    alerts.push({ severity: 'info', code: 'AL_JOINTS', message: 'Aluminium joints: clean, apply contact compound, use Belleville washers or plated contact surfaces.' })
  }
  if (input.phaseConfig === '3P+N' && input.neutralPct === 200) {
    alerts.push({ severity: 'info', code: 'NEUTRAL_HARMONICS', message: '200 % neutral selected for triplen-harmonic loads.', reference: 'IEC 60364-5-52 Annex E' })
  }
  if (recommended.factors.some((f) => f.engineeringDefault)) {
    alerts.push({ severity: 'info', code: 'ENGINEERING_DEFAULT', message: 'One or more factors are engineering defaults (marked [E]) — verify against IEC TR 60890 / type tests.' })
  }
  if (input.standard === 'US') {
    alerts.push({ severity: 'info', code: 'US_BASIS', message: 'UL 891 temperature-rise basis estimated from DIN 43671 physics data; listed equipment ratings are governed by manufacturer type tests.' })
  }

  return {
    input, recommended, thermalOnly, upsized: isOverride ? [] : upsized, isOverride, shortCircuit, auxiliary, clearance,
    alerts, noSolution: false, alternatives: [],
  }
}

/** Cu vs Al for the same duty (FR-016). Overrides are not carried across. */
export function compareMaterials(input: BusbarInput): MaterialComparison {
  return {
    cu: calculateBusbar({ ...input, material: 'Cu' }),
    al: calculateBusbar({ ...input, material: 'Al' }),
  }
}

/** Mass per metre of an arrangement (kg/m): DIN table value for metric rows, density otherwise. */
export function massPerMetre(result: AmpacityResult, material: 'Cu' | 'Al'): number {
  const { size, n } = result.arrangement
  if (size.dinRow) return n * (material === 'Cu' ? size.dinRow.cuKgM : size.dinRow.alKgM)
  const density = material === 'Cu' ? 8.89 : 2.7
  return (n * size.areaMm2 * density) / 1000
}
