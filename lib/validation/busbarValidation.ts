/**
 * Busbar input validation (Zod). Ranges per specs/016-busbar-sizing/data-model.md.
 */
import { z } from 'zod'
import type { BusbarInput } from '@/types/busbar'
import { RISE_VALUES } from '@/lib/calculations/busbar/defaults'

const num = (label: string) => z.number({ message: `${label} must be a number` }).refine(Number.isFinite, `${label} must be a number`)

export const busbarInputSchema = z
  .object({
    standard: z.enum(['IEC', 'US']),
    currentType: z.enum(['AC', 'DC']),
    phaseConfig: z.enum(['3P', '3P+N', '1P']),
    frequency: z.union([z.literal(50), z.literal(60)]),
    systemVoltage: num('System voltage').refine((v) => v > 0, 'System voltage must be greater than zero'),
    designCurrent: num('Design current')
      .refine((v) => v > 0, 'Design current must be greater than zero')
      .refine((v) => v <= 10000, 'Design current must be 10 000 A or less'),
    material: z.enum(['Cu', 'Al']),
    alGrade: z.enum(['1350', '6101']),
    finish: z.enum(['bare', 'painted']),
    barsPerPhase: z.union([z.literal('auto'), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    minThicknessMm: z.union([z.literal(2), z.literal(3), z.literal(5), z.literal(10)]),
    orientation: z.enum(['edgewise', 'flatwise']),
    enclosure: z.enum(['open', 'ventilated', 'sealed']),
    factorOverrides: z.object({
      orientation: num('Orientation factor').min(0.3, 'Factor must be 0.3–1.0').max(1, 'Factor must be 0.3–1.0').nullable().optional(),
      enclosure: num('Enclosure factor').min(0.3, 'Factor must be 0.3–1.0').max(1, 'Factor must be 0.3–1.0').nullable().optional(),
    }),
    ambient: num('Ambient temperature').min(-10, 'Ambient must be −10 to 60 °C').max(60, 'Ambient must be −10 to 60 °C (DIN 43671 k2 range)'),
    tempRise: num('Temperature rise'),
    maxBarTemp: z.union([z.literal(70), z.literal(85), z.literal(90), z.literal(105)]),
    altitude: num('Altitude').min(0, 'Altitude must be 0–5000 m').max(5000, 'Altitude must be 0–5000 m'),
    faultCurrent: num('Fault current').min(0.1, 'Fault current must be 0.1–200 kA').max(200, 'Fault current must be 0.1–200 kA').nullable(),
    faultDuration: num('Fault duration').min(0.01, 'Duration must be 0.01–3 s').max(3, 'Duration must be 0.01–3 s (adiabatic range)'),
    peakMethod: z.enum(['table', 'xr', 'factor']),
    xrRatio: num('X/R ratio').min(0.1, 'X/R must be 0.1–100').max(100, 'X/R must be 0.1–100'),
    peakFactor: num('Peak factor').min(1, 'Peak factor must be 1.0–2.83').max(2.83, 'Peak factor must be 1.0–2.83'),
    finalScTemp: z.union([z.literal(200), z.literal(250)]),
    phaseSpacing: num('Phase spacing').min(20, 'Phase spacing must be 20–1000 mm').max(1000, 'Phase spacing must be 20–1000 mm'),
    supportSpan: num('Support span').min(100, 'Support span must be 100–3000 mm').max(3000, 'Support span must be 100–3000 mm'),
    beamType: z.enum(['continuous', 'simple']),
    plasticFactor: z.union([z.literal(1), z.literal(1.5)]),
    yieldStrength: num('Yield strength').min(30, 'Rp0.2 must be 30–400 N/mm²').max(400, 'Rp0.2 must be 30–400 N/mm²').nullable(),
    neutralPct: z.union([z.literal(50), z.literal(100), z.literal(200)]),
    runLength: num('Run length').min(0, 'Run length must be 0–500 m').max(500, 'Run length must be 0–500 m'),
    powerFactor: num('Power factor').min(0.1, 'Power factor must be 0.1–1.0').max(1, 'Power factor must be 0.1–1.0'),
    densityCheck: z.boolean(),
    alDensityLimit: z.union([z.literal(700), z.literal(750)]),
    impulseVoltage: z.union([z.literal(2.5), z.literal(4), z.literal(6), z.literal(8), z.literal(12)]),
  })
  .superRefine((v, ctx) => {
    if (!RISE_VALUES[v.standard].includes(v.tempRise)) {
      ctx.addIssue({
        code: 'custom',
        path: ['tempRise'],
        message: `Temperature rise must be one of ${RISE_VALUES[v.standard].join(' / ')} for ${v.standard === 'IEC' ? 'IEC 61439-1' : 'UL 891'}`,
      })
    }
    if (v.currentType === 'DC' && v.phaseConfig !== '1P') {
      ctx.addIssue({ code: 'custom', path: ['phaseConfig'], message: 'DC systems use the single-phase/DC (2-conductor) configuration' })
    }
    const vMax = v.currentType === 'DC' ? 1500 : 1000
    if (v.systemVoltage > vMax) {
      ctx.addIssue({ code: 'custom', path: ['systemVoltage'], message: `LV scope: voltage must be ≤ ${vMax} V ${v.currentType}` })
    }
  })

export interface BusbarValidation {
  success: boolean
  errors: Partial<Record<keyof BusbarInput | string, string>>
}

export function validateBusbarInput(input: BusbarInput): BusbarValidation {
  const r = busbarInputSchema.safeParse(input)
  if (r.success) return { success: true, errors: {} }
  const errors: Record<string, string> = {}
  for (const issue of r.error.issues) {
    const key = issue.path.join('.') || 'form'
    if (!errors[key]) errors[key] = issue.message
  }
  return { success: false, errors }
}
