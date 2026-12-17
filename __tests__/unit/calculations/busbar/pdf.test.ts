import { describe, it, expect } from 'vitest'
import {
  buildBusbarReportContent, generateBusbarPDF, BUSBAR_DISCLAIMER, BUSBAR_REFERENCES,
} from '@/lib/pdfGenerator.busbar'
import { calculateBusbar } from '@/lib/calculations/busbar/calculate'
import { defaultInput } from '@/lib/calculations/busbar/defaults'
import type { BusbarInput } from '@/types/busbar'

const exampleB = (patch: Partial<BusbarInput> = {}): BusbarInput => ({
  ...defaultInput('IEC'), designCurrent: 1600, finish: 'painted', enclosure: 'open', barsPerPhase: 1,
  faultCurrent: 50, faultDuration: 1, peakMethod: 'table', phaseSpacing: 100, supportSpan: 500, ...patch,
})
const flat = (sections: ReturnType<typeof buildBusbarReportContent>) =>
  sections.map((s) => [s.title, ...s.rows.flat()].join('\n')).join('\n')

describe('buildBusbarReportContent (FR-019)', () => {
  const result = calculateBusbar(exampleB())
  const text = flat(buildBusbarReportContent(result))

  it('lists every input', () => {
    for (const s of ['Design current Ib', '1600 A', 'Copper ETP', 'painted', 'edgewise', 'open', '35 °C', '+35 K', '50 kA rms for 1 s', 'IEC 61439-1 Table 7']) {
      expect(text).toContain(s)
    }
  })
  it('shows the recommended size in both units, area, mass and upsizing', () => {
    expect(text).toContain('1 × (120 × 10 mm) Cu')
    expect(text).toMatch(/≈ 1 × \(4-3\/4" × 3\/8"\) Cu/)
    expect(text).toContain('1200 mm² (1.860 in²)')
    expect(text).toContain('10.68 kg/m (7.18 lb/ft)')
    expect(text).toContain('Upsized due to Short-Circuit Mechanical Withstand')
  })
  it('includes every factor with its reference', () => {
    for (const f of result.recommended!.factors) {
      expect(text).toContain(f.label)
      expect(text).toContain(f.reference)
    }
  })
  it('includes short-circuit, neutral/PE, losses, VD and clearance values', () => {
    for (const s of ['Peak current i_p', '105.0 kA', 'Thermal S_min', 'Bending stress', 'Max support span', 'Neutral', 'PE bar', 'Voltage drop', 'Losses', 'IEC 61439-1 Table 1', 'Compliance summary']) {
      expect(text).toContain(s)
    }
  })
  it('no-solution report lists alternatives', () => {
    const t = flat(buildBusbarReportContent(calculateBusbar(exampleB({ designCurrent: 10000, material: 'Al' }))))
    expect(t).toContain('NO STANDARD SIZE')
    expect(t).toContain('Alternative 1')
  })
})

describe('generateBusbarPDF', () => {
  it('renders A4 for IEC and Letter for US, with disclaimer and references', () => {
    const iec = generateBusbarPDF(calculateBusbar(exampleB()))
    expect(iec.internal.pageSize.getWidth()).toBeCloseTo(210, 0)
    const raw = iec.output() as string
    expect(raw).toContain('Busbar Sizing Calculation Sheet')
    expect(raw).toContain('Disclaimer')
    expect(raw).toContain('DIN 43671')
    const us = generateBusbarPDF(calculateBusbar({ ...defaultInput('US'), faultCurrent: null }))
    expect(us.internal.pageSize.getWidth()).toBeCloseTo(215.9, 0)
  })
  it('disclaimer and references are non-empty', () => {
    expect(BUSBAR_DISCLAIMER).toMatch(/PE stamp/)
    expect(BUSBAR_REFERENCES.length).toBeGreaterThanOrEqual(6)
  })
})
