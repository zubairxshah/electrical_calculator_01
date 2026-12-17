---
id: 018
title: Busbar sizing calculator SDD run
stage: green
date: 2026-12-18
surface: agent
model: claude-opus-5-5
feature: 016-busbar-sizing
branch: 016-busbar-sizing
user: zubairxshah
command: /sp.auto
labels: ["busbar", "DIN-43671", "IEC-61439", "UL-891", "IEC-60865", "short-circuit", "calculator"]
links:
  spec: specs/016-busbar-sizing/spec.md
  ticket: null
  adr: null
  pr: null
files:
 - specs/016-busbar-sizing/spec.md
 - specs/016-busbar-sizing/plan.md
 - specs/016-busbar-sizing/research.md
 - specs/016-busbar-sizing/data-model.md
 - specs/016-busbar-sizing/contracts/calculation-api.md
 - specs/016-busbar-sizing/quickstart.md
 - specs/016-busbar-sizing/tasks.md
 - specs/016-busbar-sizing/checklists/requirements.md
 - types/busbar.ts
 - lib/standards/busbarData.ts
 - lib/calculations/busbar/ampacity.ts
 - lib/calculations/busbar/sizing.ts
 - lib/calculations/busbar/shortCircuit.ts
 - lib/calculations/busbar/auxiliary.ts
 - lib/calculations/busbar/clearance.ts
 - lib/calculations/busbar/calculate.ts
 - lib/calculations/busbar/defaults.ts
 - lib/calculations/busbar/format.ts
 - lib/calculations/busbar/units.ts
 - lib/calculations/busbar/index.ts
 - lib/validation/busbarValidation.ts
 - lib/pdfGenerator.busbar.ts
 - stores/useBusbarStore.ts
 - components/busbar/BusbarInputForm.tsx
 - components/busbar/BusbarResultCard.tsx
 - components/busbar/FactorTable.tsx
 - components/busbar/ShortCircuitCard.tsx
 - components/busbar/AuxiliaryCard.tsx
 - components/busbar/BusbarCrossSection.tsx
 - components/busbar/MaterialComparison.tsx
 - components/busbar/BusbarHistorySidebar.tsx
 - components/busbar/BusbarReferenceDialog.tsx
 - components/busbar/BusbarErrorBoundary.tsx
 - components/busbar/InfoTip.tsx
 - components/busbar/fields.tsx
 - components/busbar/tooltips.ts
 - app/busbar-sizing/page.tsx
 - app/busbar-sizing/BusbarTool.tsx
 - components/layout/Sidebar.tsx
 - components/layout/TopNavigation.tsx
 - app/page.tsx
tests:
 - __tests__/unit/calculations/busbar/data.test.ts
 - __tests__/unit/calculations/busbar/units.test.ts
 - __tests__/unit/calculations/busbar/validation.test.ts
 - __tests__/unit/calculations/busbar/ampacity.test.ts
 - __tests__/unit/calculations/busbar/sizing.test.ts
 - __tests__/unit/calculations/busbar/shortCircuit.test.ts
 - __tests__/unit/calculations/busbar/auxiliary.test.ts
 - __tests__/unit/calculations/busbar/clearance.test.ts
 - __tests__/unit/calculations/busbar/calculate.test.ts
 - __tests__/unit/calculations/busbar/pdf.test.ts
---

## Prompt

1. hi
2. We'll do what is remaining, but first we want to create another engineering calculator for sizing busbar here is my prompt and then we can further move on Role & Objective:
Act as a Senior Electrical Engineer and Full-Stack Web Developer. Build a responsive, professional-grade Busbar Sizing Calculator web application for an electrical engineering website. The tool must accurately size Copper (Cu) and Aluminum (Al) rectangular busbars for Low Voltage (LV) panels and switchboards, accounting for thermal limits, temperature rise, environmental derating, installation orientation, and short-circuit withstand capacity across both International (IEC) and US (NEC/UL/IEEE) standards.
furhter here https://share.google/aimode/8rEaGVkokTyCXOrRy
3. (clarify answers) Ampacity: Tables + correction (Recommended); SC check: Thermal + mechanical (Recommended); Extras: Losses & voltage drop, Cu vs Al comparison, Neutral & PE bar sizing, PDF report + history; Link: I'll paste it now
4. D:\prompteng\elec_calc\xyz read the docx file and proceed

## Response snapshot

**Pipeline**: Ran `/sp.auto` from `main` on a new branch, `016-busbar-sizing`, which keeps it independent of PR #7.

**specify**: 5 user stories and 31 FRs. The Google AI Mode share link could not be fetched, so the requirements came from the user's docx (`xyz/Busbar_Sizing_Calculator_Prompt.docx`). The docx added system voltage, 3P+N, rise option sets, auto-upsize flags, R_ac/X_L voltage drop with a > 1 % warning, the SVG cross-section with clearances, unit switching and tooltips.

**clarify**: Table-based ampacity, thermal + mechanical short-circuit, and all four extras.

**plan/research**: Reference data was verified from fetched catalogues rather than recalled:
- DIN 43671/43670 26-row Cu/Al table, k2 grid, and 2/3-bar ratios. The mechanical method reproduces the Druseidt support-distance table to < 0.5 %.
- Imperial sizes use a power-law fit to the DIN data (max error 3.3 %; exponents match Melsom–Booth).
- [E] engineering defaults (orientation, enclosure, 4-bar, Rp0.2, UL spacings) are flagged for user verification.
- No ADR: the decisions are local to this calculator.

**tasks/analyze**: 44 tasks. Two HIGH findings were fixed: the spec claimed sub-conductor force modelling, and the catalogue sizes didn't match the data.

**implement**: Built the engine, Zod validation, Zustand store and history (20), the PDF calculation sheet, 10 UI components plus the page, and nav entries in Design & Installation.

**Decisions and corrections**:
- The engine's ordered search found 3×50×5 (750 mm²) for Example A, which the hand calculation missed. The quickstart was corrected, and single-bar Examples B and D were pinned to 1 bar per phase.
- An ambient below 20 °C is evaluated at 20 °C with the same rise (conservative).

**Results**:
- Busbar tests: 129/129 pass.
- Full suite: 11 failures, all pre-existing (earthing, breaker validation, lighting); identical on a clean baseline.
- tsc: 0 new errors (324 pre-existing in older tests).
- `next build` passes.
- 42/44 tasks complete. Open: T043 (verify [E] values against licensed standards) and T044 (manual browser walkthrough).

## Outcome

- ✅ Impact: Calculator #25, `/busbar-sizing`. Cu/Al rectangular busbar sizing to IEC (DIN 43671 + IEC 61439-1) and US (UL 891 rise + NEC 366.23 density), with IEC 60865-1 thermal/mechanical short-circuit, auto-upsizing, neutral/PE, losses/VD, clearances, SVG cross-section, Cu vs Al comparison, PDF and history.
- 🧪 Tests: 129 new unit tests across 10 files, all green. They include golden quickstart Examples A–E and the Druseidt support-span reproduction.
- 📁 Files: 8 spec artifacts, 25 new source files, 3 nav/home edits, 10 test files.
- 🔁 Next prompts: T043 data verification; T044 browser walkthrough; commit + PR for 016; then the earlier backlog (PR #7 T043, 014 T030 + PR, arc-flash T031, unit converter).
- 🧠 Reflection: An exhaustive ordered search beats hand enumeration: the engine found a smaller multi-bar arrangement than the worked example. Fetching and extracting the catalogue PDFs turned "recalled" data into verified data, and confirmed the mechanical method numerically.

## Evaluation notes (flywheel)

- Failure modes observed: The share.google link was unfetchable (stub page). One hand-calculated example missed a candidate. Rounded hand values (m, k, l_max) needed full-precision recomputation.
- Graders run and results (PASS/FAIL): vitest busbar PASS (129/129); next build PASS; tsc (busbar scope) PASS.
- Prompt variant (if applicable): /sp.auto with a docx-supplied requirements extension.
- Next experiment (smallest change to try): Compute golden examples with the independent Python reference before writing quickstart prose, not after.
