/** Unit conversions for the busbar calculator (engine is SI; convert only at the UI/PDF edge). */

export const MM_PER_IN = 25.4
export const MM2_PER_IN2 = 645.16
export const M_PER_FT = 0.3048
/** 1 kg/m = 0.671969 lb/ft */
export const LBFT_PER_KGM = 0.671969

export const mmToIn = (mm: number) => mm / MM_PER_IN
export const inToMm = (inch: number) => inch * MM_PER_IN
export const mm2ToIn2 = (mm2: number) => mm2 / MM2_PER_IN2
export const cToF = (c: number) => (c * 9) / 5 + 32
export const fToC = (f: number) => ((f - 32) * 5) / 9
/** Temperature difference K → °F difference */
export const kToFDelta = (k: number) => (k * 9) / 5
export const mToFt = (m: number) => m / M_PER_FT
export const ftToM = (ft: number) => ft * M_PER_FT
export const kgmToLbft = (kgm: number) => kgm * LBFT_PER_KGM

/** Format a number with fixed decimals, trimming nothing (engineering display) */
export function fmt(x: number, decimals = 1): string {
  if (!Number.isFinite(x)) return '—'
  return x.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
}
