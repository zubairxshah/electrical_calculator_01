---
description: "Task list for the Busbar Sizing Calculator"
---

# Tasks: Busbar Sizing Calculator

**Input**: Design documents from `/specs/016-busbar-sizing/`
**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/calculation-api.md](./contracts/calculation-api.md), [quickstart.md](./quickstart.md)

**Tests**: REQUIRED for calculation logic (Constitution V). Within each story, test tasks come first and MUST fail before the matching implementation.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on incomplete tasks)
- Paths are relative to the repo root `D:\prompteng\elec_calc\`

## Conventions

- Native `number` arithmetic (ADR-007, plan D11). Boundary comparisons use ε = 1e-9, and rounding happens only in the UI/PDF.
- Engine is SI. Unit conversion happens only in `units.ts` callers (UI/PDF).
- Store handlers use `useBusbarStore.getState()`, never `useCallback([store])`. Numeric inputs use focus/blur local string state.
- Components in `components/busbar/` are presentational. Only `BusbarTool.tsx` and `BusbarHistorySidebar.tsx` import the store.
- Alert styles as in arc-flash/panel-schedule.

---

## Phase 1: Setup

- [X] T001 Create directories `lib/calculations/busbar/`, `components/busbar/`, `app/busbar-sizing/`, `__tests__/unit/calculations/busbar/`

## Phase 2: Foundational (blocks all stories)

- [X] T002 Create `types/busbar.ts` with every type in data-model.md: `BusbarInput` with all enums, `BarSize`, `DinRow`, `Arrangement`, `CorrectionFactor`, `AmpacityResult`, `ShortCircuitResult`, `AuxiliaryResult`, `ClearanceResult`, `Alert` with its code union, `BusbarResult`, `MaterialComparison`, `HistoryEntry`, and the store state/actions types
- [X] T003 [P] Write `__tests__/unit/calculations/busbar/data.test.ts`:
  - DIN table has 26 rows; spot rows 12×2, 100×10 and 200×10 have all 8 columns (research R1)
  - k2 grid shape is 9×12; (35, 65) = 1; (40, 105) is between 1.45 and 1.55; blank cells are null
  - PARALLEL_TABLE rows match R3
  - imperial catalogue has 22 sizes with correct mm conversion
  - material constants match R8/R11
- [X] T004 Create `lib/standards/busbarData.ts`. Transcribe R1, R2, R3, R12 and the IEC 61439-1 Table 7 peak factors, plus `MATERIALS`, `METRIC_CATALOGUE` (from the DIN rows) and `IMPERIAL_CATALOGUE` (R6)
- [X] T005 [P] Write `__tests__/unit/calculations/busbar/units.test.ts`: mm↔in, °C↔°F, m↔ft, kg/m↔lb/ft (×0.671969), round-trip precision ≤ 1e-9, fraction labels (6.35 mm → 1/4", 9.525 → 3/8")
- [X] T006 [P] Create `lib/calculations/busbar/units.ts`
- [X] T007 [P] Write `__tests__/unit/calculations/busbar/validation.test.ts`:
  - default IEC and US inputs are valid
  - each range rule from data-model.md is enforced: Ib ≤ 0, tempRise not in the family's set, ambient > 60, a ≤ pack thickness, PF > 1, DC with 3P
- [X] T008 [P] Create `lib/validation/busbarValidation.ts` (Zod schema, `validateBusbarInput`) and `defaultInput(standard)` in `lib/calculations/busbar/defaults.ts`

## Phase 3: User Story 1: Size a busbar for a design current (P1) 🎯 MVP

**Goal**: Recommend the smallest standard arrangement whose derated rating covers Ib, showing all factors.
**Independent test**: Quickstart Examples A, C and E.

- [X] T009 [P] [US1] Write `__tests__/unit/calculations/busbar/ampacity.test.ts`:
  - k2 bilinear: grid points, midpoints, clamp below 20 °C, RangeError above 60 °C, above 120 °C bar or at a null cell
  - `barTempForK2` inverse (35 °C, 1.06667 → 68.33)
  - fit coefficients for Cu AC bare (1.85755, 0.50927, 0.36065) to 1e-4; every DIN row within 3.5 % for all 8 columns
  - `kParallel`: (2, 40) = 1.798, (3, 100) = 2.186, (2, 90) interpolated, (4, 40) = 3.017, width clamps
  - `kAltitude`: IEC 2000 m = 1, 3000 m = 0.98; US 2000 m = 0.98, 3600 m = 0.948
  - `ratingFor` Example A 1×80×10 painted → 1650; DC uses the DC/AC column ratio; Al 6101 grade factor 0.96667
- [X] T010 [US1] Implement `lib/calculations/busbar/ampacity.ts` (contract §2)
- [X] T011 [P] [US1] Write `__tests__/unit/calculations/busbar/sizing.test.ts`:
  - enumeration order (area, then n, then width)
  - Example A → 1×80×10 Cu, 1650 A, 96.97 %
  - Example C → 1/4"×6", 2035.7 A, density 1333 A/in² fails
  - Example E → 3×60×5 Al, 1622.1 A
  - fixed bars-per-phase respected
  - Ib exactly equal to the rating passes (ε)
  - Ib above the largest arrangement → null
- [X] T012 [US1] Implement `lib/calculations/busbar/sizing.ts` (contract §3, including `densityCheck`)
- [X] T013 [US1] Implement the orchestrator in `lib/calculations/busbar/calculate.ts` and the barrel `lib/calculations/busbar/index.ts`:
  - ampacity path, `NO_SOLUTION` with alternatives, override (FR-010)
  - alerts `ENGINEERING_DEFAULT`, `US_BASIS`, `EXTRAPOLATED`, `FOUR_BARS`, `AL_JOINTS`, `TEMP_OVER_105`, `AMBIENT_CLAMPED`, `ALTITUDE`, `DENSITY`
- [X] T014 [P] [US1] Write `__tests__/unit/calculations/busbar/calculate.test.ts` (US1 part):
  - Example A result object, including the factor list with references
  - NO_SOLUTION for 20 000 A Al single bar
  - override of a failing size → OVERRIDE_FAILS
  - US_BASIS alert present for US
- [X] T015 [US1] Create `stores/useBusbarStore.ts`: persist v1 `electromate-busbar` with input and override; partialize excludes results; history actions use key `electromate-busbar-history`, FIFO, 20 entries
- [X] T016 [P] [US1] Create `components/busbar/InfoTip.tsx` ('?' popover tooltip) and the tooltip texts (FR-030) in `components/busbar/tooltips.ts`
- [X] T017 [US1] Create `components/busbar/BusbarInputForm.tsx`:
  - standard toggle that switches units and defaults (FR-028)
  - system, material, finish, bars, orientation, enclosure, ambient, rise options per family, altitude
  - SC, neutral, run length, PF and density sections (collapsible)
  - numeric focus/blur fields; validation errors inline
- [X] T018 [P] [US1] Create `components/busbar/BusbarResultCard.tsx`: recommended size in mm and inch, area mm²/in², kg/m and lb/ft, derated rating, utilisation bar, status badges, upsizing flags, alerts list, and a size picker to override the recommendation with any catalogue arrangement plus a "reset to recommended" action (FR-010)
- [X] T019 [US1] Create `app/busbar-sizing/page.tsx` (metadata) and `app/busbar-sizing/BusbarTool.tsx` (client orchestrator: validate, then `calculateBusbar` in `useMemo`; layout like panel-schedule)
- [X] T020 [US1] Add Busbar Sizing to the Design & Installation category in `components/layout/Sidebar.tsx` and `components/layout/TopNavigation.tsx`, and add a card to `app/page.tsx`

**Checkpoint**: run `npx vitest run __tests__/unit/calculations/busbar` and `npx tsc --noEmit`.

## Phase 4: User Story 2: Short-circuit withstand (P1)

**Goal**: Thermal and mechanical checks, maximum span, and auto-upsizing with flags.
**Independent test**: Quickstart Example B and the Druseidt reproduction.

- [X] T021 [P] [US2] Write `__tests__/unit/calculations/busbar/shortCircuit.test.ts`:
  - κ(X/R = 10) = 1.746 (IEC 60909)
  - peak table boundaries (5 → 1.5, 5.01 → 1.7, 50 → 2.1, 50.1 → 2.2)
  - m factor Example B = 0.013820; DC m = 0
  - adiabatic k: Cu 90→250 = 143.2, Cu 30→250 = 176, Al 30→250 = 116, Example B k = 134.76
  - S_min Example B = 373.6
  - F′ = 19 095.9 N/m, σ = 326.7, l_max = 437.4
  - Druseidt reproduction (849, 670, 692 mm) with Rp = 300
  - 1P force formula without √3/2
  - β = 1 versus 0.73, and q = 1.5
- [X] T022 [US2] Implement `lib/calculations/busbar/shortCircuit.ts` (contract §4)
- [X] T023 [US2] Extend `calculate.ts`:
  - when faultCurrent is set, re-recommend with the SC predicate
  - `upsized` reasons and `UPSIZED_SC_THERMAL` / `UPSIZED_SC_MECH` alerts
  - `SC_DURATION`, `SPACING_SMALL`
  - "not checked" when no fault data
- [X] T024 [P] [US2] Add Example B cases to `calculate.test.ts`: thermalOnly 80×10 → recommended 120×10, mechanical flag, result `maxSpanMm` for the recommended arrangement; no-fault input → `shortCircuit.checked === false`
- [X] T025 [US2] Create `components/busbar/ShortCircuitCard.tsx` (I_th, i_p, k, S_min vs S, F′, σ vs limit, l_max with the span hint, pass/fail badges, a link to `/short-circuit` per FR-022)

**Checkpoint**: vitest and tsc.

## Phase 5: User Story 3: Derating detail (P2)

**Goal**: An auditable factor table, editable [E] factors and range guards.
**Independent test**: Change the ambient from 35 to 50 °C and switch edgewise → flatwise. The derated rating drops, and both factor rows change with references.

- [X] T026 [P] [US3] Create `components/busbar/FactorTable.tsx`: one row per factor with value, driving input, reference and an [E] badge; product row; derated vs Ib
- [X] T027 [US3] Add factor override inputs (orientation, enclosure) in `BusbarInputForm.tsx`, wired through `factorOverrides`; add a test in `ampacity.test.ts` that an override replaces the default and is still flagged
- [X] T028 [US3] Show range errors (k2 range, altitude cap) as blocking messages in `BusbarTool.tsx` rather than results

## Phase 6: User Story 4: Neutral & PE, losses, voltage drop (P3)

**Goal**: Neutral and PE bars, ΔT_actual, R_ac/X_L, losses, voltage drop and clearances.
**Independent test**: Quickstart Example D.

- [X] T029 [P] [US4] Write `__tests__/unit/calculations/busbar/auxiliary.test.ts`:
  - Example D: θ_op 68.33, R_dc 0.025645 mΩ/m, R_ac/R_dc 1.1236, X 0.11528 mΩ/m, ΔV 0.4723 V / 0.118 %, 73.77 W/m, 442.6 W
  - PE: k 156.19, 322.3 mm² adiabatic, table governs at 400 → 40×10
  - neutral 50 % / 100 % / 200 %
  - 1P and DC voltage-drop formulas
  - ΔT below the table bound flagged
- [X] T030 [US4] Implement `lib/calculations/busbar/auxiliary.ts` (contract §5)
- [X] T031 [P] [US4] Write `__tests__/unit/calculations/busbar/clearance.test.ts`: IEC U_imp 8 kV → 8 mm, UL 480 V → 1" / 2", 240 V → ¾" / 1¼", gap = a − pack thickness, fail when the gap is below the clearance
- [X] T032 [US4] Implement `lib/calculations/busbar/clearance.ts` (contract §6) and wire auxiliary, clearance, `VD_OVER_1` and `CLEARANCE` into `calculate.ts`
- [X] T033 [P] [US4] Create `components/busbar/AuxiliaryCard.tsx` (neutral, PE, ΔT_actual, R_ac, X_L, losses, VD with the 1 % flag, density)
- [X] T034 [US4] Create `components/busbar/BusbarCrossSection.tsx`: responsive SVG of L1–L3 (+N) and PE packs drawn to scale; width, thickness, gap, phase spacing and minimum clearance dimension lines; dual-unit labels; colour per phase; a clearance warning outline

## Phase 7: User Story 5: Report, comparison, history (P3)

**Goal**: PDF calculation sheet, Cu vs Al comparison and restorable history.
**Independent test**: Export the PDF for Example B; compare Cu/Al; reload and restore from history.

- [X] T035 [P] [US5] Add `compareMaterials` tests to `calculate.test.ts` (Example A/E: Cu 1×80×10 vs Al 3×60×5; kg/m 7.12 vs 3 × 0.81)
- [X] T036 [US5] Implement `compareMaterials` in `calculate.ts` and create `components/busbar/MaterialComparison.tsx`
- [X] T037 [P] [US5] Write `__tests__/unit/calculations/busbar/pdf.test.ts`: `buildBusbarReportContent(result)` includes every input, the recommended size in both units, all factors with references, SC values, neutral/PE, VD, clearances, references and the disclaimer
- [X] T038 [US5] Create `lib/pdfGenerator.busbar.ts` (A4, jsPDF, content builder + renderer, green box for the recommended size, formulas section)
- [X] T039 [US5] Create `components/busbar/BusbarHistorySidebar.tsx` and wire save/restore/delete/clear in `BusbarTool.tsx`
- [X] T040 [US5] Create `components/busbar/BusbarReferenceDialog.tsx`: methods, the data source table (DIN, Druseidt, EM), [E] list, limits and standards editions

## Phase 8: Polish & cross-cutting

- [X] T041 Add `components/busbar/BusbarErrorBoundary.tsx` around the tool. The visual check at 375 px moved into T044.
- [X] T042 Run the full suite `npx vitest run`, then `npx tsc --noEmit` and `npx next build`; fix any regressions
  - Busbar: 129/129 tests pass across 10 files.
  - Full suite: 11 failures in earthing, breaker-validation and lighting tests. They fail identically on a clean baseline, so they are not regressions.
  - tsc: 324 errors, all pre-existing in older test files; 0 in busbar files.
  - `next build` passes; `/busbar-sizing` prerenders.
- [ ] T043 USER VERIFICATION (release-blocking): check the [E] values and transcriptions against licensed copies: DIN 43671/43670 table and k2; orientation and enclosure factors (R4); 4-bar factor; Rp0.2 defaults; IEC 61439-1 Table 1 (non-8 kV rows) and Table 7; UL 891 spacing table; IEC 60865-1 Table 6 final short-circuit temperature
- [ ] T044 Manual browser walkthrough per quickstart "Manual walkthrough"

---

## Dependencies

- Setup (T001) → Foundational (T002–T008) → US1 (T009–T020).
- US2, US3 and US4 each depend only on the US1 engine (T010, T012, T013). They can be done in any order.
- US5 depends on US1. Its PDF content becomes complete once US2 and US4 exist.
- Polish comes last.

## Parallel examples

- Foundational: T003, T005 and T007 (tests) in parallel; then T004, T006 and T008.
- US1: T009, T011 and T014 (tests) together; T016 and T018 (components) alongside T015.
- US4: T029 and T031 (tests) together; T033 alongside T034.

## Implementation strategy

The MVP is Phases 1–3 (US1), followed by US2, which is required before any design use. Then US3, then US4 and US5. Run the checkpoint (vitest + tsc) after every story.
