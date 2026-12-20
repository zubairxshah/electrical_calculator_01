# Calculation API Contract: Busbar (016)

All functions are pure and synchronous, and they never mutate their inputs. Every function is exported from `lib/calculations/busbar/index.ts`.

## §1 Data (`lib/standards/busbarData.ts`)
- `DIN_TABLE: DinRow[]`: 26 rows, research R1, verbatim
- `K2_GRID: { airTemps: number[]; barTemps: number[]; values: (number|null)[][] }`: research R2
- `PARALLEL_TABLE: { widthMm: number; k2: number; k3: number }[]`, plus `FOUR_BAR_RATIO = 3.0/2.45`
- `METRIC_CATALOGUE: BarSize[]`, `IMPERIAL_CATALOGUE: BarSize[]`
- `MATERIALS`: ρ20, α, density, default Rp0.2, adiabatic K and β
- `IEC_CLEARANCE: Record<Uimp, mm>`, `UL_SPACING: {maxV, airIn, surfaceIn}[]`, `PEAK_FACTOR_TABLE`

## §2 Ampacity (`ampacity.ts`)
- `k2(air, bar): number`: bilinear interpolation. It throws a `RangeError` (code `K2_RANGE`) when air > 60, bar > 120, bar < 50 or a blank cell is involved. An air temperature below 20 is clamped to 20.
- `barTempForK2(air, k2): { bar, belowTable }`: inverse along the row
- `baseRating(size, material, column): { value, source, extrapolated }`: table row, or the fit for sizes off the table
- `fitCoefficients(material, column): {c, a, b}`: least squares over DIN rows, memoised
- `kParallel(n, widthMm): number`
- `kAltitude(altitude, standard): number`
- `ratingFor(arrangement, input): AmpacityResult`

## §3 Sizing (`sizing.ts`)
- `enumerateArrangements(input): Arrangement[]`: sorted by total area ascending, then n ascending, then width ascending
- `recommend(input, predicate?): AmpacityResult | null`: the first arrangement with `derated ≥ Ib − 1e-9` and `predicate` true
- `densityCheck(arrangement, Ib, material, alLimit)`

## §4 Short circuit (`shortCircuit.ts`)
- `kappaFromXR(xr)`, `peakFactorFromTable(kA)`, `mFactor(kappa, f, tk)`
- `adiabaticK(material, thetaI, thetaF)`
- `thermalCheck(arrangement, input, thetaI)`: S_min and pass
- `mechanicalCheck(arrangement, input)`: F′, Z, σ, limit, l_max and pass
- `shortCircuitCheck(arrangement, input, thetaI): ShortCircuitResult`

## §5 Auxiliary (`auxiliary.ts`)
- `actualTemperature(rating, Ib, input)`
- `resistance(arrangement, material, grade, theta, currentType, finish)`
- `reactance(arrangement, a, f, phaseConfig)`
- `voltageDrop(...)`, `losses(...)`, `sizeNeutral(...)`, `sizePE(...)`

## §6 Clearance (`clearance.ts`)
- `clearanceCheck(input, packThicknessMm): ClearanceResult`

## §7 Orchestrator (`calculate.ts`)
- `calculateBusbar(input, override?): BusbarResult`
  1. Size for ampacity (thermalOnly).
  2. If the SC check is enabled, re-run `recommend` with predicate = thermal ∧ mechanical. Record the reason for upsizing in `upsized`.
  3. Run the auxiliary checks, the clearance check and the alerts.
- `compareMaterials(input): MaterialComparison`

**Alert codes**:

| Code | Severity | Meaning |
|---|---|---|
| `NO_SOLUTION` | error | no catalogue arrangement passes |
| `UPSIZED_SC_THERMAL` | warning | "Upsized due to Short-Circuit Thermal Withstand" |
| `UPSIZED_SC_MECH` | warning | "Upsized due to Short-Circuit Mechanical Withstand" |
| `OVERRIDE_FAILS` | error | the user-selected arrangement fails a check |
| `TEMP_OVER_105` | warning | final temperature > 105 °C (IEC 61439-1 Table 6 / material contact) |
| `CLEARANCE` | warning | phase gap < minimum clearance |
| `VD_OVER_1` | warning | %VD > 1 % |
| `DENSITY` | warning | US current density exceeds the limit |
| `AMBIENT_CLAMPED` | info | ambient < 20 °C clamped to the k2 grid |
| `ALTITUDE` | info | altitude factor < 1 applied |
| `EXTRAPOLATED` | info | rating from the DIN fit beyond the table range |
| `AL_JOINTS` | info | Al joint treatment advisory |
| `FOUR_BARS` | info | 4-bar factor extrapolated |
| `SC_DURATION` | warning | t outside 0.01–3 s |
| `SPACING_SMALL` | warning | a < 2 × pack thickness (k12 = 1 assumption weak) |
| `ENGINEERING_DEFAULT` | info | an [E] factor in use |
| `US_BASIS` | info | UL basis estimated from DIN physics |

## §8 Validation (`lib/validation/busbarValidation.ts`)
- `busbarInputSchema` (Zod): the ranges from data-model.md
- `validateBusbarInput(input): { success, errors: Record<field, msg> }`
