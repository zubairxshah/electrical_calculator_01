/**
 * Busbar Sizing Calculator — types (feature 016)
 * Engine values are SI: mm, mm², °C, A, kA, N/mm², m (run length). Units convert only at the UI/PDF edge.
 */

export type BusbarStandard = 'IEC' | 'US'
export type CurrentType = 'AC' | 'DC'
export type PhaseConfig = '3P' | '3P+N' | '1P'
export type Frequency = 50 | 60
export type BusbarMaterial = 'Cu' | 'Al'
export type AlGrade = '1350' | '6101'
export type Finish = 'bare' | 'painted'
export type BarsPerPhase = 'auto' | 1 | 2 | 3 | 4
/** Thinnest bar the selector may use (mm). 5 mm = practical power busbar; 2–3 mm strips are for earthing/light duty. */
export type MinThickness = 2 | 3 | 5 | 10
export type BusbarUiMode = 'simple' | 'advanced'
/** Simple mode: maximum busbar operating temperature (°C); the rise becomes maxBarTemp − ambient. */
export type MaxBarTemp = 70 | 85 | 90 | 105
export type Orientation = 'edgewise' | 'flatwise'
export type Enclosure = 'open' | 'ventilated' | 'sealed'
export type PeakMethod = 'table' | 'xr' | 'factor'
export type BeamType = 'continuous' | 'simple'
export type NeutralPct = 50 | 100 | 200
export type ImpulseVoltage = 2.5 | 4 | 6 | 8 | 12

export interface BusbarInput {
  standard: BusbarStandard
  currentType: CurrentType
  phaseConfig: PhaseConfig
  frequency: Frequency
  systemVoltage: number
  designCurrent: number
  material: BusbarMaterial
  alGrade: AlGrade
  finish: Finish
  barsPerPhase: BarsPerPhase
  minThicknessMm: MinThickness
  orientation: Orientation
  enclosure: Enclosure
  factorOverrides: { orientation?: number | null; enclosure?: number | null }
  ambient: number
  tempRise: number
  /** Simple mode only — advanced mode uses tempRise */
  maxBarTemp: MaxBarTemp
  altitude: number
  /** kA rms symmetrical; null = short-circuit check skipped */
  faultCurrent: number | null
  faultDuration: number
  peakMethod: PeakMethod
  xrRatio: number
  peakFactor: number
  finalScTemp: 200 | 250
  /** Phase centre-to-centre spacing (mm) */
  phaseSpacing: number
  /** Insulator support span (mm) */
  supportSpan: number
  beamType: BeamType
  plasticFactor: 1 | 1.5
  /** N/mm²; null = material default */
  yieldStrength: number | null
  neutralPct: NeutralPct
  /** m */
  runLength: number
  powerFactor: number
  densityCheck: boolean
  alDensityLimit: 700 | 750
  impulseVoltage: ImpulseVoltage
}

export interface RatingColumns {
  acBare: number
  acPaint: number
  dcBare: number
  dcPaint: number
}

export interface DinRow {
  widthMm: number
  thicknessMm: number
  cuKgM: number
  cu: RatingColumns
  alKgM: number
  al: RatingColumns
}

export interface BarSize {
  id: string
  system: 'metric' | 'imperial'
  widthMm: number
  thicknessMm: number
  /** e.g. "80 × 10 mm" */
  label: string
  /** e.g. 3" × 3/8" */
  labelImperial: string
  areaMm2: number
  dinRow?: DinRow
}

export interface Arrangement {
  size: BarSize
  n: 1 | 2 | 3 | 4
  totalAreaMm2: number
  /** n·t + (n−1)·gap, gap = t */
  packThicknessMm: number
}

export type FactorKey =
  | 'temp' | 'enclosure' | 'orientation' | 'parallel' | 'finish' | 'frequency' | 'altitude' | 'grade'

export interface CorrectionFactor {
  key: FactorKey
  label: string
  value: number
  basis: string
  reference: string
  engineeringDefault: boolean
}

export interface AmpacityResult {
  arrangement: Arrangement
  baseRating: number
  factors: CorrectionFactor[]
  deratedRating: number
  utilisation: number
  pass: boolean
  ratingSource: 'DIN table' | 'DIN fit'
  extrapolated: boolean
}

export interface ShortCircuitResult {
  checked: boolean
  ipKA: number
  kappa: number
  m: number
  n: number
  ithKA: number
  kFactor: number
  thetaI: number
  thetaF: number
  sMinMm2: number
  thermalPass: boolean
  forcePerM: number
  zMm3: number
  stress: number
  permissibleStress: number
  maxSpanMm: number
  mechanicalPass: boolean
}

export interface DensityResult {
  aPerIn2: number
  aPerMm2: number
  limit: number
  pass: boolean
}

export interface NeutralResult {
  current: number
  pct: NeutralPct
  rating: AmpacityResult | null
}

export interface PeResult {
  sMinMm2: number
  adiabaticMm2: number | null
  tableMm2: number
  governedBy: 'adiabatic' | 'table54.2'
  size: BarSize | null
}

export interface AuxiliaryResult {
  neutral: NeutralResult | null
  pe: PeResult
  thetaOp: number
  deltaTActual: number
  deltaTBelowTable: boolean
  rdcOhmPerM: number
  racRatio: number
  racOhmPerM: number
  xOhmPerM: number
  lossWPerM: number
  lossTotalW: number
  conductors: number
  voltageDropV: number
  voltageDropPct: number
  density: DensityResult | null
}

export interface ClearanceResult {
  basis: 'IEC 61439-1 Table 1' | 'UL 891'
  phaseToPhaseMm: number
  phaseToEarthMm: number
  overSurfaceMm: number | null
  actualGapMm: number
  pass: boolean
}

export type AlertCode =
  | 'NO_SOLUTION' | 'UPSIZED_SC_THERMAL' | 'UPSIZED_SC_MECH' | 'OVERRIDE_FAILS' | 'TEMP_OVER_105'
  | 'CLEARANCE' | 'VD_OVER_1' | 'DENSITY' | 'AMBIENT_CLAMPED' | 'ALTITUDE' | 'EXTRAPOLATED' | 'AL_JOINTS'
  | 'FOUR_BARS' | 'SC_DURATION' | 'SPACING_SMALL' | 'ENGINEERING_DEFAULT' | 'US_BASIS' | 'MULTI_BAR_LOSSES'
  | 'NEUTRAL_HARMONICS'

export interface BusbarAlert {
  severity: 'error' | 'warning' | 'info'
  code: AlertCode
  message: string
  reference?: string
}

export interface ArrangementOverride {
  sizeId: string
  n: 1 | 2 | 3 | 4
}

export interface BusbarResult {
  input: BusbarInput
  /** Selected arrangement (recommendation after SC upsizing, or the user's override) */
  recommended: AmpacityResult | null
  /** Smallest arrangement on ampacity alone */
  thermalOnly: AmpacityResult | null
  upsized: ('thermal' | 'mechanical')[]
  isOverride: boolean
  shortCircuit: ShortCircuitResult | null
  auxiliary: AuxiliaryResult | null
  clearance: ClearanceResult | null
  alerts: BusbarAlert[]
  noSolution: boolean
  alternatives: string[]
}

export interface MaterialComparison {
  cu: BusbarResult
  al: BusbarResult
}

export interface BusbarHistoryEntry {
  id: string
  timestamp: string
  name: string
  input: BusbarInput
  override: ArrangementOverride | null
  summary: { label: string; deratedRating: number; utilisation: number; status: 'pass' | 'fail' }
}

export interface BusbarState {
  mode: BusbarUiMode
  input: BusbarInput
  override: ArrangementOverride | null
  history: BusbarHistoryEntry[]
}

export interface BusbarActions {
  setMode: (mode: BusbarUiMode) => void
  setField: <K extends keyof BusbarInput>(key: K, value: BusbarInput[K]) => void
  setStandard: (standard: BusbarStandard) => void
  setOverride: (override: ArrangementOverride | null) => void
  reset: () => void
  loadInput: (input: BusbarInput, override?: ArrangementOverride | null) => void
  refreshHistory: () => void
  saveToHistory: (name: string, result: BusbarResult) => void
  deleteFromHistory: (id: string) => void
  clearHistory: () => void
}
