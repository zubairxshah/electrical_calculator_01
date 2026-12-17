/**
 * Clearances (contract §6; research R12). IEC 61439-1 Table 1 by rated impulse withstand voltage;
 * UL 891 spacings by voltage class [E].
 */
import type { BusbarInput, ClearanceResult } from '@/types/busbar'
import { IEC_CLEARANCE, UL_SPACING } from '@/lib/standards/busbarData'
import { EPS } from './ampacity'
import { MM_PER_IN } from './units'

export function clearanceCheck(input: BusbarInput, packThicknessMm: number): ClearanceResult {
  const actualGapMm = input.phaseSpacing - packThicknessMm
  if (input.standard === 'IEC') {
    const c = IEC_CLEARANCE[input.impulseVoltage]
    return {
      basis: 'IEC 61439-1 Table 1',
      phaseToPhaseMm: c,
      phaseToEarthMm: c,
      overSurfaceMm: null,
      actualGapMm,
      pass: actualGapMm >= c - EPS,
    }
  }
  const row = UL_SPACING.find((r) => input.systemVoltage <= r.maxV + EPS) ?? UL_SPACING[UL_SPACING.length - 1]
  const air = row.airIn * MM_PER_IN
  return {
    basis: 'UL 891',
    phaseToPhaseMm: air,
    phaseToEarthMm: air,
    overSurfaceMm: row.surfaceIn * MM_PER_IN,
    actualGapMm,
    pass: actualGapMm >= air - EPS,
  }
}
