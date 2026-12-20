// PDF calculation sheet for the Busbar Sizing Calculator (feature 016, FR-019)
// DIN 43671/43670 · IEC 61439-1 · IEC 60865-1 · IEC 60909-0 · IEC 60364-5-54 · UL 891 · NEC 366.23

import jsPDF from 'jspdf'
import packageJson from '@/package.json'
import type { BusbarInput, BusbarResult } from '@/types/busbar'
import { arrangementLabel, areaLabel, lengthLabel, massLabel } from '@/lib/calculations/busbar/format'
import { massPerMetre } from '@/lib/calculations/busbar/calculate'
import { cToF, kToFDelta, mToFt } from '@/lib/calculations/busbar/units'

export const BUSBAR_DISCLAIMER =
  'Disclaimer: Calculations for informational purposes; PE stamp/certification is the user\'s responsibility. ' +
  'Ratings use DIN 43671/43670 still-air data with correction factors; assemblies must be verified per IEC 61439-1 ' +
  '(type test, comparison or calculation per IEC TR 60890) or UL 891 listing. Factors marked [E] are engineering ' +
  'defaults to be confirmed against licensed standards and manufacturer data.'

export const BUSBAR_REFERENCES = [
  'DIN 43671:1975 / DIN 43670:1975 — continuous current ratings of Cu / Al busbars, correction factor k2',
  'IEC 61439-1:2020 — LV assemblies: temperature-rise limits, Table 1 clearances, Table 7 peak factor n',
  'IEC 60865-1:2011 — short-circuit currents: thermal (Annex A m, n) and mechanical (force, bending stress) effects',
  'IEC 60909-0:2016 — peak factor kappa = 1.02 + 0.98 e^(-3R/X)',
  'IEC 60949 / IEC 60364-5-54:2011 Annex A — adiabatic k constants; Table 54.2 protective conductor',
  'UL 891 12th ed. — switchboard temperature rise and spacings; NEC 2023 366.23(A) current density',
  'ANSI C37.20.1 — altitude correction of continuous current',
]

export const BUSBAR_FORMULAS = [
  'I_derated = I_base x K_temp x K_enclosure x K_orientation x K_parallel x K_finish x K_frequency x K_altitude',
  'S_min = I_th x sqrt(t) / k,  I_th = I_k x sqrt(m + n),  k = K x sqrt(ln((theta_f + beta)/(theta_i + beta)))',
  'F\' = (mu0/2pi) x (sqrt3/2) x i_p^2 / a,  sigma = V x beta x F\' x l^2 / (8 Z) <= q x Rp0.2,  Z = n w t^2 / 6',
  'dV = sqrt3 x I x L x (R_ac cos phi + X sin phi),  X = 2 pi f x 2e-7 x ln(GMD/GMR)',
]

export interface ReportSection {
  title: string
  rows: [string, string][]
}

const yesNo = (b: boolean) => (b ? 'PASS' : 'FAIL')

function inputRows(i: BusbarInput): [string, string][] {
  const us = i.standard === 'US'
  return [
    ['Design standard', us ? 'US (UL 891 / NEC 366 & 408 / IEEE C37.20.1)' : 'International (IEC 61439-1 / DIN 43671)'],
    ['System', `${i.currentType}${i.currentType === 'AC' ? ` ${i.frequency} Hz` : ''}, ${i.phaseConfig}, ${i.systemVoltage} V`],
    ['Design current Ib', `${i.designCurrent} A`],
    ['Material / finish', `${i.material === 'Cu' ? 'Copper ETP (C11000)' : `Aluminium ${i.alGrade === '6101' ? '6101-T61' : '1350'}`}, ${i.finish}`],
    ['Bars per phase', String(i.barsPerPhase)],
    ['Orientation / enclosure', `${i.orientation}, ${i.enclosure}`],
    ['Ambient', `${i.ambient} °C (${cToF(i.ambient).toFixed(0)} °F)`],
    ['Permissible rise', `+${i.tempRise} K (+${kToFDelta(i.tempRise).toFixed(0)} °F) -> ${i.ambient + i.tempRise} °C`],
    ['Altitude', `${i.altitude} m (${mToFt(i.altitude).toFixed(0)} ft)`],
    ['Short circuit', i.faultCurrent ? `${i.faultCurrent} kA rms for ${i.faultDuration} s; peak ${i.peakMethod === 'table' ? 'IEC 61439-1 Table 7' : i.peakMethod === 'xr' ? `X/R ${i.xrRatio}` : `n = ${i.peakFactor}`}` : 'not checked'],
    ['Phase spacing / support span', `${lengthLabel(i.phaseSpacing)} / ${lengthLabel(i.supportSpan)}`],
    ['Run length / PF', `${i.runLength} m (${mToFt(i.runLength).toFixed(1)} ft) / ${i.powerFactor}`],
  ]
}

/** Pure content model of the report — every value that is printed (testable without jsPDF). */
export function buildBusbarReportContent(result: BusbarResult): ReportSection[] {
  const sections: ReportSection[] = [{ title: 'Inputs', rows: inputRows(result.input) }]
  const r = result.recommended
  if (!r) {
    sections.push({
      title: 'Result',
      rows: [
        ['Status', 'NO STANDARD SIZE SATISFIES ALL CRITERIA'],
        ...result.alerts.map((a) => [a.code, a.message] as [string, string]),
        ...result.alternatives.map((a, k) => [`Alternative ${k + 1}`, a] as [string, string]),
      ],
    })
    return sections
  }
  const label = arrangementLabel(r, result.input.material)
  const aux = result.auxiliary!
  sections.push({
    title: result.isOverride ? 'Selected busbar (user override)' : 'Recommended busbar',
    rows: [
      ['Size', `${label.primary}  ${label.secondary}`],
      ['Cross-section', areaLabel(r.arrangement.totalAreaMm2)],
      ['Mass', massLabel(massPerMetre(r, result.input.material))],
      ['Derated ampacity', `${r.deratedRating.toFixed(0)} A vs Ib ${result.input.designCurrent} A — ${yesNo(r.pass)}`],
      ['Utilisation', `${(r.utilisation * 100).toFixed(1)} %`],
      ['Actual temperature rise', `${aux.deltaTBelowTable ? '<= ' : ''}${aux.deltaTActual.toFixed(1)} K (bar ${aux.thetaOp.toFixed(1)} °C)`],
      ...(result.upsized.length ? [['Upsizing', result.upsized.map((u) => `Upsized due to Short-Circuit ${u === 'thermal' ? 'Thermal' : 'Mechanical'} Withstand`).join('; ')] as [string, string]] : []),
    ],
  })
  sections.push({
    title: 'Derating factors',
    rows: [
      ['I_base', `${r.baseRating.toFixed(0)} A (${r.ratingSource})`],
      ...r.factors.map((f) => [`${f.label}${f.engineeringDefault ? ' [E]' : ''}`, `${f.value.toFixed(3)} — ${f.basis} — ${f.reference}`] as [string, string]),
      ['I_derated', `${r.deratedRating.toFixed(0)} A`],
    ],
  })
  const sc = result.shortCircuit
  sections.push({
    title: 'Short-circuit withstand',
    rows: sc && sc.checked
      ? [
          ['Peak current i_p', `${sc.ipKA.toFixed(1)} kA (kappa ${sc.kappa.toFixed(3)})`],
          ['Thermal equivalent I_th', `${sc.ithKA.toFixed(2)} kA (m ${sc.m.toFixed(4)}, n ${sc.n})`],
          ['k factor', `${sc.kFactor.toFixed(1)} A·s^0.5/mm² (${sc.thetaI} -> ${sc.thetaF} °C)`],
          ['Thermal S_min', `${sc.sMinMm2.toFixed(0)} mm² vs ${r.arrangement.totalAreaMm2.toFixed(0)} mm² — ${yesNo(sc.thermalPass)}`],
          ['Force per metre', `${sc.forcePerM.toFixed(0)} N/m`],
          ['Bending stress', `${sc.stress.toFixed(1)} N/mm² vs ${sc.permissibleStress.toFixed(0)} N/mm² (Z ${sc.zMm3.toFixed(0)} mm³) — ${yesNo(sc.mechanicalPass)}`],
          ['Max support span', lengthLabel(sc.maxSpanMm)],
        ]
      : [['Status', 'Not checked — no fault current entered']],
  })
  const n = aux.neutral
  sections.push({
    title: 'Neutral, PE, losses and voltage drop',
    rows: [
      ['Neutral', n ? (n.rating ? `${n.pct} % (${n.current.toFixed(0)} A): ${arrangementLabel(n.rating, result.input.material).primary}` : `${n.pct} %: no standard size`) : 'none (no neutral)'],
      ['PE bar', aux.pe.size ? `${aux.pe.size.label} (${aux.pe.size.labelImperial}); S_min ${aux.pe.sMinMm2.toFixed(0)} mm² (${aux.pe.governedBy === 'adiabatic' ? 'adiabatic' : 'IEC 60364-5-54 Table 54.2'})` : `S_min ${aux.pe.sMinMm2.toFixed(0)} mm² — no single bar`],
      ['R_dc / R_ac / X_L', `${(aux.rdcOhmPerM * 1e6).toFixed(2)} / ${(aux.racOhmPerM * 1e6).toFixed(2)} / ${(aux.xOhmPerM * 1e6).toFixed(2)} µOhm/m`],
      ['Losses', `${aux.lossWPerM.toFixed(1)} W/m per conductor; ${aux.lossTotalW.toFixed(0)} W total (${aux.conductors} conductors)`],
      ['Voltage drop', `${aux.voltageDropV.toFixed(2)} V (${aux.voltageDropPct.toFixed(3)} %) — ${aux.voltageDropPct > 1 ? 'exceeds 1 %' : 'within 1 %'}`],
      ...(aux.density ? [['Current density', `${aux.density.aPerIn2.toFixed(0)} A/in² (${aux.density.aPerMm2.toFixed(2)} A/mm²) vs ${aux.density.limit} A/in² — ${yesNo(aux.density.pass)}`] as [string, string]] : []),
    ],
  })
  const c = result.clearance!
  sections.push({
    title: 'Clearances',
    rows: [
      ['Basis', c.basis],
      ['Minimum phase-phase / phase-earth', `${lengthLabel(c.phaseToPhaseMm)} / ${lengthLabel(c.phaseToEarthMm)}${c.overSurfaceMm ? `; over surface ${lengthLabel(c.overSurfaceMm)}` : ''}`],
      ['Gap between phase packs', `${lengthLabel(c.actualGapMm)} — ${yesNo(c.pass)}`],
    ],
  })
  sections.push({
    title: 'Compliance summary',
    rows: [
      ['Ampacity', yesNo(r.pass)],
      ['Short-circuit thermal', sc?.checked ? yesNo(sc.thermalPass) : 'not checked'],
      ['Short-circuit mechanical', sc?.checked ? yesNo(sc.mechanicalPass) : 'not checked'],
      ['Clearance', yesNo(c.pass)],
      ...result.alerts.filter((a) => a.severity !== 'info').map((a) => [a.code, a.message] as [string, string]),
    ],
  })
  return sections
}

/** Helvetica (WinAnsi) lacks these glyphs */
const pdfSafe = (s: string) =>
  s
    .replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/→/g, '->').replace(/√/g, 'sqrt').replace(/×/g, 'x')
    .replace(/≈/g, '~').replace(/µ/g, 'u').replace(/Ω/g, 'Ohm').replace(/κ/g, 'kappa').replace(/σ/g, 'sigma')
    .replace(/θ/g, 'theta').replace(/—/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/−/g, '-')

export function generateBusbarPDF(result: BusbarResult): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: result.input.standard === 'US' ? 'letter' : 'a4' })
  const LEFT = 14
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()
  const RIGHT = pageW - LEFT
  const BOTTOM = pageH - 14
  let y = 16
  const checkPage = (needed: number) => {
    if (y + needed > BOTTOM) {
      doc.addPage()
      y = 16
    }
  }

  doc.setFontSize(15)
  doc.setFont('helvetica', 'bold')
  doc.text('Busbar Sizing Calculation Sheet', LEFT, y)
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.text(pdfSafe(`ElectroMate v${packageJson.version} · ${new Date().toLocaleString()}`), RIGHT, y, { align: 'right' })
  y += 8

  const r = result.recommended
  if (r) {
    const label = arrangementLabel(r, result.input.material)
    doc.setFillColor(220, 252, 231)
    doc.setDrawColor(34, 197, 94)
    doc.roundedRect(LEFT, y, RIGHT - LEFT, 14, 2, 2, 'FD')
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text(pdfSafe(label.primary), LEFT + 4, y + 6)
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.text(pdfSafe(`${label.secondary} · ${r.deratedRating.toFixed(0)} A derated · ${(r.utilisation * 100).toFixed(1)} % utilised`), LEFT + 4, y + 11)
    y += 19
  }

  for (const section of buildBusbarReportContent(result)) {
    checkPage(14)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text(pdfSafe(section.title), LEFT, y)
    y += 1.5
    doc.setDrawColor(160)
    doc.line(LEFT, y, RIGHT, y)
    y += 4.5
    doc.setFontSize(8.5)
    for (const [k, v] of section.rows) {
      const lines = doc.splitTextToSize(pdfSafe(v), RIGHT - LEFT - 62) as string[]
      checkPage(lines.length * 4 + 1)
      doc.setFont('helvetica', 'bold')
      doc.text(pdfSafe(k), LEFT, y)
      doc.setFont('helvetica', 'normal')
      doc.text(lines, LEFT + 62, y)
      y += lines.length * 4 + 0.6
    }
    y += 3
  }

  const block = (title: string, items: string[]) => {
    checkPage(14)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text(title, LEFT, y)
    y += 5.5
    doc.setFontSize(8)
    doc.setFont('helvetica', 'normal')
    for (const it of items) {
      const lines = doc.splitTextToSize(pdfSafe(`• ${it}`), RIGHT - LEFT) as string[]
      checkPage(lines.length * 3.8)
      doc.text(lines, LEFT, y)
      y += lines.length * 3.8 + 0.5
    }
    y += 3
  }
  block('Formulas', BUSBAR_FORMULAS)
  block('Standard references', BUSBAR_REFERENCES)

  const lines = doc.splitTextToSize(pdfSafe(BUSBAR_DISCLAIMER), RIGHT - LEFT) as string[]
  checkPage(lines.length * 3.6)
  doc.setFontSize(7.5)
  doc.text(lines, LEFT, y)
  return doc
}

export function downloadBusbarPDF(result: BusbarResult): void {
  const doc = generateBusbarPDF(result)
  const blob = doc.output('blob')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `busbar-sizing-${result.input.designCurrent}A-${result.input.material}.pdf`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
