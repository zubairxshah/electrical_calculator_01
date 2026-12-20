import type { BusbarInput, BusbarStandard } from '@/types/busbar'

/** Engineering defaults per standard family (FR-005, data-model.md) */
export function defaultInput(standard: BusbarStandard): BusbarInput {
  const iec = standard === 'IEC'
  return {
    standard,
    currentType: 'AC',
    phaseConfig: '3P+N',
    frequency: iec ? 50 : 60,
    systemVoltage: iec ? 400 : 480,
    designCurrent: iec ? 1600 : 2000,
    material: 'Cu',
    alGrade: '6101',
    finish: 'bare',
    barsPerPhase: 'auto',
    minThicknessMm: 5,
    orientation: 'edgewise',
    enclosure: 'ventilated',
    factorOverrides: {},
    ambient: iec ? 35 : 40,
    tempRise: iec ? 35 : 65,
    // Simple mode: same bar temperature as the advanced default (35 + 35 = 70 °C IEC, 40 + 65 = 105 °C UL)
    maxBarTemp: iec ? 70 : 105,
    altitude: 0,
    // Short-circuit check is opt-in: a blanket 50 kA / 1 s default upsized small feeders (e.g. 200 A → 120 × 10).
    faultCurrent: null,
    faultDuration: iec ? 1 : 0.5,
    peakMethod: 'table',
    xrRatio: 10,
    peakFactor: 2.1,
    finalScTemp: 200,
    phaseSpacing: iec ? 100 : 101.6,
    supportSpan: iec ? 500 : 457.2,
    beamType: 'continuous',
    plasticFactor: 1,
    yieldStrength: null,
    neutralPct: 100,
    runLength: iec ? 2 : 1.8288,
    powerFactor: 0.85,
    densityCheck: !iec,
    alDensityLimit: 700,
    impulseVoltage: 8,
  }
}

/** Valid temperature-rise options per family */
export const RISE_VALUES: Record<BusbarStandard, number[]> = { IEC: [35, 55, 70], US: [30, 50, 65] }
