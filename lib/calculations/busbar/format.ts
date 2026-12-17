/** Shared presentation helpers (UI + PDF) — dual-unit labels (FR-026). */
import type { AmpacityResult, BusbarMaterial } from '@/types/busbar'
import { inchLabel } from '@/lib/standards/busbarData'
import { kgmToLbft, mm2ToIn2 } from './units'

export function arrangementLabel(r: AmpacityResult, material: BusbarMaterial): { primary: string; secondary: string } {
  const { size, n } = r.arrangement
  const metric = `${n} × (${size.widthMm % 1 === 0 ? size.widthMm : size.widthMm.toFixed(1)} × ${size.thicknessMm % 1 === 0 ? size.thicknessMm : size.thicknessMm.toFixed(2)} mm) ${material}`
  const imperial = `${n} × (${size.labelImperial ?? inchLabel(size.widthMm, size.thicknessMm)}) ${material}`
  return size.system === 'imperial'
    ? { primary: imperial, secondary: `= ${metric}` }
    : { primary: metric, secondary: `≈ ${imperial}` }
}

export function areaLabel(mm2: number): string {
  return `${mm2.toFixed(0)} mm² (${mm2ToIn2(mm2).toFixed(3)} in²)`
}

export function massLabel(kgm: number): string {
  return `${kgm.toFixed(2)} kg/m (${kgmToLbft(kgm).toFixed(2)} lb/ft)`
}

export function lengthLabel(mm: number): string {
  return `${mm.toFixed(1)} mm (${(mm / 25.4).toFixed(2)} in)`
}
