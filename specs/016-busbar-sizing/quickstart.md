# Quickstart & Worked Examples: Busbar Sizing (016)

Run the tests with `npx vitest run __tests__/unit/calculations/busbar`. The app page is at `/busbar-sizing`.

The examples were calculated by hand and checked with an independent Python reference (2026-12-17). They become the golden cases in the unit tests.

## Example A: IEC copper sizing (US1)

Inputs: IEC, AC 50 Hz, 3P+N, 400 V, Ib = 1600 A, Cu, painted, auto bars, edgewise, open air, Ta = 35 °C, ΔT = +35 K (bar 70 °C), altitude 0.

- K_temp = k2(35, 70) = **1.10** (DIN grid)
- Candidates are taken in order of increasing total area, then fewer bars, then the narrower bar:
  - 2×60×5 (600 mm²): 688 × (826/688) × 1.745 × 1.10 = 1585.6 A → fail
  - 3×40×5 (600 mm²): 573 × 2.464 × 1.10 = 1553.1 A → fail
  - 3×50×5 (750 mm²): 697 × (2390/1000) × 1.10 = **1832.4 A** → pass
- **Recommended (auto): 3 × (50 × 5) mm Cu**. Derated rating 1832.4 A, utilisation **87.32 %**, 750 mm²
- **With 1 bar per phase fixed**: 1 × (80 × 10) mm Cu = 1240 × (1500/1240) × 1.10 = **1650 A**, utilisation 96.97 %, 800 mm² (1.240 in²), 7.12 kg/m (4.785 lb/ft)
- **With 2 bars per phase fixed**: 2 × 40×10 and 2 × 80×5 tie at 800 mm², and the narrower bar wins: **2 × (40 × 10)** = 850 × 1.798 × 1.10 = 1681 A

> Correction (2026-12-17): the first hand calculation missed 3×50×5 (750 mm²). The engine's ordered search found it. Examples B and D fix **1 bar per phase** so the single-bar hand calculations stay valid.

## Example B: short-circuit upsizing (US2)

Example A with **1 bar per phase**, plus: Ik = 50 kA, t = 1 s, peak method = table (IEC 61439-1 Table 7, 20 < I ≤ 50 → n = 2.1), a = 100 mm, span = 500 mm, β = 0.73, q = 1, Rp0.2 = 250 N/mm², θf = 200 °C.

- **Thermal** (1×80×10):
  - κ = 2.1/√2 = 1.48492. m = 1/(2·50·1·|ln(0.48492)|) × (1 − e^{−144.7}) = **0.013817**
  - I_th = 50 × √1.013820 = **50.344 kA**
  - k = 226·√ln(434.5/304.5) = **134.75**
  - S_min = 50 344 / 134.75 = **373.6 mm²**, which is less than 800, so it passes
- **Mechanical** (1×80×10):
  - i_p = 105 kA
  - F′ = 2e-7 × 0.866025 × 105000² / 0.1 = **19 095.9 N/m**
  - Z = 80·10²/6 = 1333.3 mm³
  - σ = 0.73 × 19 095.9 × 0.5² / (8 × 1.3333e-6) = **326.7 N/mm²**, which exceeds 250, so it **fails**
  - l_max = **437.4 mm**
- **Auto-upsize** (predicate: ampacity, thermal and mechanical at 500 mm):
  - 1×100×10: Z = 1666.7 → σ = 261.4 → fail
  - 1×120×10: Z = 2000 → σ = 217.8 → pass
  - **Result: 1 × (120 × 10) mm Cu**, flagged **"Upsized due to Short-Circuit Mechanical Withstand"**

## Example C: US imperial with density check (US1/FR-029)

Inputs: US, AC 60 Hz, 3P, 480 V, Ib = 2000 A, Cu, bare, auto, edgewise, ventilated (0.80), Ta = 40 °C, ΔT = +65 °C (bar 105 °C), density check on.

- K_temp = k2(40, 105) = **1.50**. The fit for Cu AC bare is c = 1.85755, a = 0.50927, b = 0.36065.
- **Recommended: 1 × (1/4" × 6") Cu** = 6.35 × 152.4 mm, 967.74 mm² (1.5 in²)
  - Base (fit) = **1696.4 A**. Derated = 1696.4 × 1.50 × 0.80 = **2035.7 A**, utilisation 98.25 %
- Density = 2000/1.5 = **1333 A/in²**, which exceeds 1000, so the **DENSITY warning** shows. The result is sized on the UL rise basis but fails the conventional density rule (FR-009).

## Example D: auxiliary results for Example A (US4)

Inputs: 1×80×10 Cu painted, Ib = 1600 A, run length 2 m, PF 0.85, 400 V, a = 100 mm, plus the Example B fault data for PE.

- **Actual temperature rise**: required k2 = 1.10 × 1600/1650 = 1.06667. On the 35 °C row this gives θ_op = **68.33 °C**, so ΔT_actual = **33.33 K**.
- **Resistance**:
  - R_dc(68.33) = 0.017241 × (1 + 0.00393 × 48.33)/800 = **0.025645 mΩ/m**
  - R_ac/R_dc = (1590/1500)² = 1.1236, so R_ac = **0.028815 mΩ/m**
- **Reactance**: GMD = 0.1·∛2 m and GMR = 0.2235 × 0.09 m, so X = **0.11528 mΩ/m**
- **Voltage drop**: ΔV = √3 × 1600 × 2 × (R·0.85 + X·0.5268) = **0.4723 V (0.118 %)**
- **Losses**: **73.77 W/m** per phase; 442.6 W total for 3 phases over 2 m
- **PE**:
  - k_PE(35 → 200) = 156.19, so the adiabatic minimum is 322.3 mm²
  - The Table 54.2 rule gives 800/2 = 400 mm², which governs
  - **PE bar = 40×10** (400 mm²; the tie with 80×5 goes to the narrower bar)
- **Neutral** at 100 % = 1×80×10

## Example E: aluminium comparison for Example A, auto bars (US5)

With Al 6101-T61 painted, the grade factor is √(57/61) = 0.96667.

- **Recommended: 3 × (60 × 5) mm Al**: 655 × 2.329 × 1.10 × 0.96667 = **1622.1 A** (900 mm²)
- 2×80×5 (800 mm²) = 1541 A → fail
- **Comparison**: Cu 3×50×5 (750 mm², 3 × 2.23 = 6.69 kg/m) vs Al 3×60×5 (900 mm², 3 × 0.81 = 2.43 kg/m)

## Mechanical validation against the Druseidt table (R9)

Settings: Rp0.2 = 300, q = 1, β = 0.73, a = 100 mm, peak given directly.

| Arrangement | i_p | Expected l_max | Table value |
|---|---|---|---|
| 1×40×10 | 42 kA | **847 mm** | 850 |
| 1×100×10 | 84 kA | **670 mm** | 670 |
| 1×60×10 | 63 kA | **691.5 mm** | 690 |

## Manual walkthrough (T0xx)

1. Open `/busbar-sizing` and enter Example A, then Example B. Check that the upsizing flag and the SVG show 120×10 bars.
2. Switch to US. Units should change to in/°F/ft and the values convert. Enter Example C and check the density warning.
3. Export the PDF and compare it with the screen. Run the Cu/Al comparison, reload the page, and restore the calculation from history.
4. Check the layout at 375 px, 768 px and 1280 px wide.
