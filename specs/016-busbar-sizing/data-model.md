# Data Model: Busbar Sizing (016)

All engine values are SI. Lengths are in mm, except run length and support span, which are in m. Temperatures are in °C, currents in A (fault values in kA), and stresses in N/mm². Unit conversion happens only in the UI and PDF layer.

## BusbarInput

| Field | Type | Rule / default (IEC · US) |
|---|---|---|
| standard | `'IEC' \| 'US'` | default IEC |
| currentType | `'AC' \| 'DC'` | AC |
| phaseConfig | `'3P' \| '3P+N' \| '1P'` | 3P+N; DC forces 1P (2-conductor) |
| frequency | `50 \| 60` | 50 · 60 |
| systemVoltage | number V | > 0, ≤ 1000 AC / 1500 DC; 400 · 480 |
| designCurrent (Ib) | number A | > 0, ≤ 10000 |
| material | `'Cu' \| 'Al'` | Cu |
| alGrade | `'1350' \| '6101'` | 6101 (only when Al) |
| finish | `'bare' \| 'painted'` | bare |
| barsPerPhase | `'auto' \| 1 \| 2 \| 3 \| 4` | auto |
| orientation | `'edgewise' \| 'flatwise'` | edgewise |
| enclosure | `'open' \| 'ventilated' \| 'sealed'` | ventilated |
| factorOverrides | `{ orientation?: number; enclosure?: number }` | 0.3–1.0 |
| ambient | number °C | −10 to 60; 35 · 40 |
| tempRise | number K | IEC {35, 55, 70}, US {30, 50, 65}; 35 · 65 |
| altitude | number m | 0–5000; 0 |
| faultCurrent | number kA \| null | 0–200; null means the SC check is skipped |
| faultDuration | number s | 0.01–3; 1.0 |
| peakMethod | `'table' \| 'xr' \| 'factor'` | table (IEC 61439-1 Table 7) |
| xrRatio / peakFactor | number | X/R 0.1–100; n 1.0–2.83 |
| finalScTemp | `200 \| 250` | 200 |
| phaseSpacing (a) | number mm | > pack thickness; 100 · 101.6 (4") |
| supportSpan | number mm | 100–3000; 500 |
| beamType | `'continuous' \| 'simple'` | continuous (β = 0.73) |
| plasticFactor q | `1 \| 1.5` | 1 |
| yieldStrength Rp0.2 | number N/mm² \| null | null → material default |
| neutralPct | `50 \| 100 \| 200` | 100 |
| runLength | number m | 0–500; 2 |
| powerFactor | number | 0.1–1; 0.85 |
| densityCheck | boolean | false · true |
| alDensityLimit | `700 \| 750` | 700 |
| impulseVoltage | `2.5 \| 4 \| 6 \| 8 \| 12` kV | 8 (IEC only) |

## BarSize (catalogue entry, `busbarData.ts`)

`{ id, system: 'metric'|'imperial', widthMm, thicknessMm, label, labelImperial?, areaMm2, dinRow?: DinRow }`

`DinRow`: `{ cuKgM, cu: {acBare, acPaint, dcBare, dcPaint}, alKgM, al: {…} }`

## Arrangement

`{ size: BarSize, n: 1..4, totalAreaMm2, packThicknessMm }`. The gap between parallel bars equals the bar thickness.

## CorrectionFactor

`{ key: 'temp'|'enclosure'|'orientation'|'parallel'|'finish'|'frequency'|'altitude'|'grade', label, value, basis: string (input that drove it), reference: string, engineeringDefault: boolean }`

## AmpacityResult

`{ arrangement, baseRating, factors: CorrectionFactor[], deratedRating, utilisation (Ib/derated), pass, ratingSource: 'DIN table'|'DIN fit', extrapolated: boolean }`

## ShortCircuitResult

`{ checked, ip_kA, kappa, m, n, ith_kA, kFactor, sMinMm2, thermalPass, forcePerM, Z_mm3, stress, permissibleStress, maxSpanMm, mechanicalPass }`

## AuxiliaryResult

```
{ neutral: Arrangement & { current } | null,
  pe: { sMinMm2, governedBy: 'adiabatic'|'table54.2', size: BarSize },
  thetaOp, deltaTActual, deltaTBelowTable: boolean,
  rdcOhmPerM, racRatio, racOhmPerM, xOhmPerM,
  lossWPerM, lossTotalW, voltageDropV, voltageDropPct,
  density: { aPerIn2, aPerMm2, limit, pass } | null }
```

## ClearanceResult

`{ basis: 'IEC 61439-1 Table 1'|'UL 891', phaseToPhaseMm, phaseToEarthMm, overSurfaceMm?, actualGapMm, pass }`

## BusbarResult

`{ input, recommended: AmpacityResult, thermalOnly: AmpacityResult, upsized: ('thermal'|'mechanical')[], shortCircuit, auxiliary, clearance, alerts: Alert[], noSolution: boolean, alternatives: string[] }`

`Alert`: `{ severity: 'error'|'warning'|'info', code, message, reference? }`

## MaterialComparison

`{ cu: BusbarResult, al: BusbarResult }`: the same input with only `material` changed. Each side reports size, total area, kg/m, W/m, SC margins.

## HistoryEntry

`{ id, timestamp, input: BusbarInput, summary: { label, deratedRating, utilisation, status } }`. Stored in `electromate-busbar-history`, FIFO, max 20 (FR-020).

## State transitions

input change → validate (Zod) → calculate (pure) → result | validation errors. Choosing a size manually (FR-010) sets `selectedOverride: {sizeId, n}`, which replaces the auto recommendation in the checks. "Reset to recommended" clears it.
