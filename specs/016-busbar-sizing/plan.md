# Implementation Plan: Busbar Sizing Calculator

**Branch**: `016-busbar-sizing` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/016-busbar-sizing/spec.md` + user docx `xyz/Busbar_Sizing_Calculator_Prompt.docx`

## Summary

This adds calculator #25 at `/busbar-sizing`. It sizes rectangular Cu and Al busbars for LV assemblies under the IEC family (DIN 43671 rating basis with IEC 61439-1 rise options) and the US family (UL 891 rise options with an NEC 366.23 current-density check).

The engine works in six steps:
1. Look up the base rating for each catalogue bar: DIN table rows for metric sizes, a fitted DIN model for imperial sizes.
2. Apply the composite derating I_base × K_temp × K_enclosure × K_orientation × K_parallel × K_finish × K_frequency × K_altitude.
3. Pick the smallest arrangement that passes.
4. Check short-circuit thermal withstand (adiabatic, IEC 60865-1 m and n factors) and mechanical withstand (IEC 60865-1 force, bending stress, maximum span), upsizing automatically with a flag when either fails.
5. Size the neutral and PE bars.
6. Compute the actual ΔT, losses, R_ac/X_L voltage drop, clearances and the Cu vs Al comparison.

The UI follows the 013 layout. It adds an SVG cross-section, unit switching tied to the standard family, tooltips, a PDF calculation sheet and history. Everything runs client-side, and there are no new dependencies.

## Technical Context

**Language/Version**: TypeScript 5 (strict), React 19.2, Next.js 16.1 (App Router, Turbopack)
**Primary Dependencies**: existing only: Zustand 5 (persist), Zod 4, jsPDF 3, shadcn/ui + Tailwind, lucide-react. **No new dependencies.**
**Storage**: localStorage: `electromate-busbar` (persist v1) and `electromate-busbar-history` (FIFO; the 20 most recent are shown, per FR-020)
**Testing**: Vitest 4, in `__tests__/unit/calculations/busbar/`
**Target Platform**: modern desktop, tablet and mobile browsers; client-side and offline-capable
**Project Type**: single Next.js web app
**Performance Goals**: full recompute (≈ 26 sizes × 4 bar counts × 2 materials) under 5 ms; validation under 100 ms (Constitution II); SC-005 allows 1 s
**Constraints**: LV ≤ 1000 V AC / 1500 V DC; rectangular bars only; 1–4 bars per phase; k2 range 20–60 °C ambient and 50–120 °C bar temperature
**Scale/Scope**: 1 route, about 9 components, 8 calculation modules plus 1 standards data module, about 10 test files

No NEEDS CLARIFICATION remains (spec Clarifications 2026-12-17; research R1–R13).

## Constitution Check

### Calculation Accuracy
- [x] Formulas are tied to standards: DIN 43671/43670 tables and k2 (R1, R2); IEC 60865-1 thermal and mechanical (R8, R9); IEC 60909 κ; IEC 61439-1 Table 7 peak factor; IEC 60364-5-54 Table 54.2 / A.54 (R10); NEC 366.23 (R7)
- [x] Test cases: worked examples A–E in quickstart.md (hand-calculated with an independent Python reference). The mechanical check reproduces the Druseidt support-distance table (R9) within 1 % for single bars.
- [x] Tolerance: table lookups are exact; formulas use `toBeCloseTo`, at least 10× tighter than SC-001 and SC-002
- [x] Native doubles per ADR-007 (no deviation)

### Safety-First Validation
- [x] Dangerous conditions are flagged: Ib above the derated rating, SC thermal or mechanical failure, final temperature over 105 °C, clearance below minimum, %VD over 1 %, k2 range exceeded, extrapolated sizes, current density exceeded (US)
- [x] Real-time Zod validation on every change
- [x] Warnings carry clause references (contracts §7)

### Standards Compliance and Traceability
- [x] Editions pinned: IEC 61439-1:2020, IEC 60865-1:2011, IEC 60909-0:2016, IEC 60364-5-54:2011, DIN 43671:1975 / DIN 43670:1975, UL 891 12th ed., NEC 2023 366.23
- [x] Every factor row shows its reference, and the PDF lists them
- [x] [E] engineering defaults (R3 4-bar, R4, R6, R9 Rp0.2, R12 UL spacings) are labelled in the UI, and a user verification task blocks release

### Test-First Development
- [x] Engine tests are written first (Red) from the quickstart, then implemented (Green)
- [x] Coverage: nominal (A, C), boundary (k2 grid edges, exactly-equal rating, 4 bars, 5000 m), edge (DC, 1P, Ib above the largest arrangement, ambient below 20 °C), error (Ib ≤ 0, spacing below pack thickness, out of k2 range)

### Professional Documentation
- [x] PDF calculation sheet with inputs, the selected arrangement (dual units), factor table, formulas, SC checks, neutral/PE, losses/VD, clearances, references, timestamp, version and disclaimer

### Progressive Enhancement
- [x] P1: US1 (sizing) and US2 (SC checks). P2: US3 (derating detail and UI factor table). P3: US4 (neutral/PE/losses/VD) and US5 (PDF, comparison, history).
- [x] Each story depends only on the US1 engine

### Other
- [x] Dual standards and units (Principle IV): IEC metric and US imperial input units, with dual-unit output
- [x] Security: no network, no PII, validated input
- [x] Additive: new files, plus nav and home edits only

**Gate result: PASS.**

## Project Structure

### Documentation

```text
specs/016-busbar-sizing/
├── spec.md · plan.md · research.md · data-model.md · quickstart.md
├── contracts/calculation-api.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
types/busbar.ts                                   # NEW: all interfaces
lib/standards/busbarData.ts                       # NEW: DIN 43671/43670 table, k2 grid, K_parallel table, imperial catalogue,
                                                  #       material props, clearances, peak-factor table
lib/calculations/busbar/
├── units.ts                                      # NEW: mm↔in, °C↔°F, m↔ft, kg/m↔lb/ft, fraction formatting
├── ampacity.ts                                   # NEW: base rating (table/fit), k2 bilinear + inverse, all K factors, derated rating
├── sizing.ts                                     # NEW: catalogue enumeration, recommend(), density check
├── shortCircuit.ts                               # NEW: κ/peak, m factor, k, S_min, force, stress, l_max
├── auxiliary.ts                                  # NEW: neutral, PE, R_dc/R_ac, X_L, losses, VD, actual ΔT
├── clearance.ts                                  # NEW: IEC Uimp / UL voltage-class spacing + check
├── calculate.ts                                  # NEW: orchestrator: sizing → SC → upsizing → auxiliary → alerts; compare(Cu, Al)
└── index.ts                                      # NEW: barrel
lib/validation/busbarValidation.ts                # NEW: Zod schema + range warnings
lib/pdfGenerator.busbar.ts                        # NEW
stores/useBusbarStore.ts                          # NEW: Zustand persist v1 + history
components/busbar/
├── BusbarInputForm.tsx                           # NEW: standard toggle, system, material, config, thermal, SC, VD inputs (unit-aware)
├── InfoTip.tsx                                   # NEW: '?' tooltip (FR-030)
├── BusbarResultCard.tsx                          # NEW: recommended size (dual units), status badges, upsizing flags
├── FactorTable.tsx                               # NEW: step-by-step factor breakdown with references
├── ShortCircuitCard.tsx                          # NEW: thermal + mechanical results, max span
├── AuxiliaryCard.tsx                             # NEW: neutral, PE, losses, VD, ΔT_actual, density
├── BusbarCrossSection.tsx                        # NEW: SVG L1/L2/L3/N/PE, dims, gaps, clearances
├── MaterialComparison.tsx                        # NEW: Cu vs Al table
├── BusbarHistorySidebar.tsx                      # NEW
└── BusbarReferenceDialog.tsx                     # NEW: methods, data sources, limits
app/busbar-sizing/page.tsx                        # NEW: metadata
app/busbar-sizing/BusbarTool.tsx                  # NEW: client orchestrator
components/layout/Sidebar.tsx, TopNavigation.tsx, app/page.tsx   # EDIT: nav + card (Design & Installation)
__tests__/unit/calculations/busbar/
├── data.test.ts · units.test.ts · ampacity.test.ts · sizing.test.ts · shortCircuit.test.ts
├── auxiliary.test.ts · clearance.test.ts · calculate.test.ts · validation.test.ts · pdf.test.ts
```

**Structure Decision**: Mirror 013. Data lives in `lib/standards/busbarData.ts` so the transcription can be checked against research.md R1/R2/R3 in one place, and each formula module is tested on its own.

## Key Design Decisions

| # | Decision | Rationale | Ref |
|---|---|---|---|
| D1 | Base = DIN AC-uncoated column; K_finish and K_frequency are column ratios | Keeps the docx's composite formula and uses the verified table exactly | R1 |
| D2 | K_temp = DIN k2 bilinear grid; block outside the grid | Cited table, not an exponent law; no silent extrapolation | R2 |
| D3 | K_parallel width-dependent from DIN multi-bar data; 4 bars extrapolated [E] | The docx's flat 1.8/2.45 over-rates wide bars by up to 20 % | R3 |
| D4 | Orientation and enclosure factors are user-editable conservative defaults [E] | No primary source available; flagged for verification | R4 |
| D5 | Imperial sizes rated with a power-law fit to DIN data (max error 3.3 %) | No verified NEMA tables; fit exponents match Melsom–Booth | R6 |
| D6 | **Revised 2026-12-19:** fewest bars per phase → minimum total area → narrower bar, from sizes ≥ `minThicknessMm` (default 5 mm); auto bars (1–4) or fixed. (Was: minimum area first, which picked packs like 4 × 20 × 2 for 400 A.) Short-circuit check is opt-in (`faultCurrent` default null). | User field report: results disagreed with panel practice (20 × 5 Cu ≈ 200 A+) | — |
| D7 | Auto-upsize iterates the same ordered catalogue until ampacity, SC thermal and SC mechanical (at the entered span) all pass; flag reason(s) | FR-023 | R8, R9 |
| D8 | Mechanical: k12 = 1, Z = n·w·t²/6 (no spacer credit), q = 1 default | Conservative; reproduces the Druseidt table | R9 |
| D9 | R_ac/R_dc from (I_DC/I_AC)² of the DIN columns | Data-derived skin factor; no extra empirical formula | R11 |
| D10 | Internal SI; unit conversion only at the input/output edge | Principle IV accuracy; one engine | — |
| D11 | Native numbers with ε = 1e-9 boundary comparisons | ADR-007 | R13 |

## Risks and Mitigations

1. **[E] factors (orientation, enclosure, 4-bar, Rp0.2, UL spacings) differ from the user's licensed standards.** *Mitigation*: the values are editable and visibly labelled, and a release-blocking verification task checks them against licensed copies.
2. **Users read the US rise basis as a UL listing rating.** *Mitigation*: a persistent note and PDF disclaimer say the result is a DIN-physics estimate and that listed equipment ratings govern.
3. **Large multi-bar AC arrangements carry proximity losses beyond R_ac/R_dc.** *Mitigation*: a note on losses/VD for n > 1, a conservative K_parallel, and a cap at 4 bars.

## Post-Design Constitution Re-check

Contracts keep every module pure and deterministic. Alerts carry clause references. PDF content satisfies Principle VI, and dual units satisfy Principle IV. **Gate: PASS.**

## Complexity Tracking

None.

## ADR Suggestion

Decision D5 (estimating US imperial ratings from a fitted DIN model) affects only this calculator, so it fails the cross-cutting test. No ADR is proposed.
