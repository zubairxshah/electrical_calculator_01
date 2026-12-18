---
id: 019
title: Busbar simplify and fix sizing
stage: refactor
date: 2026-12-19
surface: agent
model: claude-opus-5-5
feature: 016-busbar-sizing
branch: 016-busbar-sizing
user: zubairxshah
command: none (direct requests)
labels: ["busbar", "sizing-fix", "simple-mode", "temperature", "ux"]
links:
  spec: specs/016-busbar-sizing/spec.md
  ticket: null
  adr: null
  pr: https://github.com/zubairxshah/electrical_calculator_01/pull/8
files:
 - lib/calculations/busbar/sizing.ts
 - lib/calculations/busbar/defaults.ts
 - lib/calculations/busbar/simple.ts
 - lib/validation/busbarValidation.ts
 - types/busbar.ts
 - stores/useBusbarStore.ts
 - app/busbar-sizing/BusbarTool.tsx
 - components/busbar/BusbarSimple.tsx
 - components/busbar/BusbarInputForm.tsx
 - components/busbar/tooltips.ts
 - specs/016-busbar-sizing/plan.md
 - __tests__/unit/calculations/busbar/simple.test.ts
 - __tests__/unit/calculations/busbar/sizing.test.ts
 - __tests__/unit/calculations/busbar/calculate.test.ts
tests:
 - __tests__/unit/calculations/busbar (153 passed)
---

## Prompt

1. hi
2. we have made the busbar calculation too much complex, let's make it a bit easy to use and input. Problem is the user gets wrong busbar sizing if a 20mm x 5mm strip generally have 200+ ampere here the calculation suggest a larger strip for same size, there are plenty of issues to work on, look for real world examples online and correct the calculations. Also simplyfy the page so most users can just get measurements properly, we can have an advance version as well for experience engineers
3. can we select temperatures based on required ambient?
4. yes commit and push to PR #8

## Response snapshot

Diagnosis: the DIN 43671 ratings were correct (20×5 Cu = 274 A open air, consistent with copper.org / Rittal / panel rules of thumb), but (a) a default 50 kA / 1 s short-circuit check upsized every result (200 A → 1 × 120 × 10) and (b) the "minimum total area first" selection picked impractical thin packs (2 × 15 × 2, 4 × 20 × 2).

Fixes: faultCurrent defaults to null (SC check opt-in, with hints on duration); selection is now fewest bars → minimum area → narrower bar from sizes ≥ minThicknessMm (default 5 mm, selectable in Advanced); persisted store bumped to v2 to drop stale 50 kA inputs. New Simple/Advanced toggle: Simple mode (BusbarSimple.tsx, lib/calculations/busbar/simple.ts) has "find size for current" / "check what a bar carries", 6 inputs, 1/2/3-bar options and a rating chart. Temperature (user chose option 1): ambient presets 25–55 °C plus maximum bar temperature 70/85/90/105 °C; rise = maxBarTemp − ambient so hot rooms derate via DIN k2; validateSimple requires ≥ 10 K margin. Plan D6 updated.

Results (Cu, ventilated panel, 35 °C): 200 A → 20×5 (241 A), 400 A → 40×5, 630 A → 80×5, 1000 A → 80×10.

## Outcome

- ✅ Impact: busbar results now match field practice; simple page usable by non-specialists, full engineering checks kept in Advanced
- 🧪 Tests: 153/153 busbar unit tests pass (new simple.test.ts; sizing/calculate tests updated to the new selection rule); tsc clean; dev-server render checked
- 📁 Files: 14 files (3 new)
- 🔁 Next prompts: decide whether to cap single-bar width (1600 A → 160×10 vs 2×80×10); T043 factor verification; T044 browser walkthrough
- 🧠 Reflection: a blanket default for an optional check (fault level) silently dominated every result — optional checks should default off

## Evaluation notes (flywheel)

- Failure modes observed: default SC inputs and min-area ordering produced technically valid but impractical answers
- Graders run and results (PASS/FAIL): vitest busbar suite PASS
- Prompt variant (if applicable): null
- Next experiment (smallest change to try): user field check of the Simple page on the Vercel preview
