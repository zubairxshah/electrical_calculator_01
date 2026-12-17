# Research: Busbar Sizing Calculator (016)

**Date**: 2026-12-17 · **Spec**: [spec.md](./spec.md)

The source documents were fetched on 2026-12-17 and their text was extracted for this research. Values below are marked:
- **[V]**: verified against the cited source text.
- **[V-sec]**: from a secondary source that cites the standard.
- **[E]**: an engineering default that is shown to the user, can be changed, and has a verification task.

---

## R1. Base continuous rating data: DIN 43671 (Cu) / DIN 43670 (Al) [V]

**Decision**: Base ratings come from the DIN 43671 / 43670 single-bar table, transcribed from the Druseidt Catalogue 4 technical appendix ("Table for the current load of copper- and aluminium busbars acc. to DIN 43671 and 43670", p. 18).
- Conditions: +35 °C still interior air, +65 °C bar temperature, vertical (edgewise) bar position.
- Emissivity: 0.4 for uncoated partly oxidised Cu, 0.35 for Al, 0.9 for painted bars.
- Materials: E-Cu F30 and E-Al.
- Eight columns: material (Cu or Al) × AC up to 60 Hz or DC × uncoated or painted.
- 26 sizes, from 12×2 to 200×10 mm.

Spot checks against other sources: 100×10 Cu uncoated AC = 1490 A, matching the ILF and EMS catalogues; 100×10 painted AC = 1810 A.

| w×t mm | kg/m Cu | Cu AC bare | Cu AC paint | Cu DC bare | Cu DC paint | kg/m Al | Al AC bare | Al AC paint | Al DC bare | Al DC paint |
|---|---|---|---|---|---|---|---|---|---|---|
| 12×2 | 0.210 | 108 | 123 | 108 | 123 | 0.060 | 84 | 97 | 84 | 97 |
| 15×2 | 0.270 | 128 | 148 | 128 | 148 | 0.080 | 100 | 118 | 100 | 118 |
| 15×3 | 0.400 | 162 | 187 | 162 | 187 | 0.120 | 126 | 148 | 126 | 148 |
| 20×2 | 0.360 | 162 | 189 | 162 | 189 | 0.110 | 127 | 150 | 127 | 150 |
| 20×3 | 0.530 | 204 | 237 | 204 | 237 | 0.160 | 159 | 188 | 159 | 188 |
| 20×5 | 0.890 | 274 | 319 | 274 | 320 | 0.270 | 214 | 254 | 214 | 254 |
| 20×10 | 1.780 | 427 | 497 | 428 | 499 | 0.540 | 331 | 393 | 331 | 393 |
| 25×3 | 0.670 | 245 | 287 | 245 | 287 | 0.200 | 190 | 228 | 191 | 228 |
| 25×5 | 1.115 | 327 | 384 | 327 | 384 | 0.340 | 255 | 305 | 255 | 305 |
| 30×3 | 0.800 | 285 | 337 | 286 | 337 | 0.240 | 222 | 267 | 222 | 268 |
| 30×5 | 1.340 | 379 | 447 | 380 | 448 | 0.410 | 295 | 356 | 296 | 356 |
| 30×10 | 2.670 | 573 | 676 | 579 | 683 | 0.810 | 445 | 536 | 447 | 538 |
| 40×3 | 1.070 | 366 | 435 | 367 | 436 | 0.320 | 285 | 346 | 285 | 346 |
| 40×5 | 1.780 | 482 | 573 | 484 | 576 | 0.540 | 376 | 456 | 376 | 457 |
| 40×10 | 3.560 | 715 | 850 | 728 | 865 | 1.080 | 557 | 677 | 561 | 682 |
| 50×5 | 2.230 | 583 | 697 | 588 | 703 | 0.680 | 455 | 556 | 456 | 558 |
| 50×10 | 4.450 | 852 | 1020 | 875 | 1050 | 1.350 | 667 | 815 | 674 | 824 |
| 60×5 | 2.670 | 688 | 826 | 696 | 836 | 0.810 | 533 | 655 | 536 | 658 |
| 60×10 | 5.340 | 985 | 1180 | 1020 | 1230 | 1.620 | 774 | 951 | 787 | 966 |
| 80×5 | 3.560 | 885 | 1070 | 902 | 1090 | 1.080 | 688 | 851 | 694 | 858 |
| 80×10 | 7.120 | 1240 | 1500 | 1310 | 1590 | 2.160 | 983 | 1220 | 1010 | 1250 |
| 100×5 | 4.450 | 1080 | 1300 | 1110 | 1340 | 1.350 | 846 | 1050 | 858 | 1060 |
| 100×10 | 8.900 | 1490 | 1810 | 1600 | 1940 | 2.700 | 1190 | 1480 | 1240 | 1540 |
| 120×10 | 10.680 | 1740 | 2110 | 1890 | 2300 | 3.240 | 1390 | 1730 | 1460 | 1830 |
| 160×10 | 14.240 | 2220 | 2700 | 2470 | 3010 | 4.320 | 1780 | 2220 | 1900 | 2380 |
| 200×10 | 17.800 | 2690 | 3290 | 3040 | 3720 | 5.400 | 2160 | 2710 | 2350 | 2960 |

**How the factors map onto the docx's composite formula**:
- `I_base` is the AC uncoated column.
- `K_finish` is painted ÷ uncoated.
- `K_frequency` is 1.0 for AC 50/60 Hz, because the table covers AC up to 60 Hz. For DC it is DC ÷ AC.

All three come straight from the table. Nothing is invented.

**The E-Al column corresponds to Al 99.5 / 1350 (≈ 61 % IACS).** For 6101-T61 (≈ 57 % IACS) the rating is multiplied by √(57/61) = 0.9667. This follows from I ∝ 1/√ρ at equal heat dissipation. It is marked [E].

**Alternatives considered**:
- IEEE 605 / CDA heat-balance model. The user rejected it in clarify Q1.
- IEC 61439-1 Annex N. It covers only small bars (≤ 30×10 mm in the operating-current table), so it is insufficient.

## R2. Temperature correction k2: DIN 43671 [V]

**Decision**: `K_temp` = DIN 43671 k2(air temperature, bar temperature), from the EM catalogue ("Charts & tables", Annex-1). Bar temperature = ambient + permissible ΔT. Values between grid points are found by bilinear interpolation.

| air \ bar | 50 | 55 | 60 | 65 | 70 | 75 | 80 | 85 | 90 | 100 | 110 | 120 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20 | 1.00 | 1.15 | 1.20 | 1.25 | 1.35 | 1.42 | 1.48 | 1.55 | 1.62 | 1.70 | 1.80 | 1.90 |
| 25 | 0.95 | 1.05 | 1.10 | 1.20 | 1.25 | 1.35 | 1.40 | 1.45 | 1.55 | 1.65 | 1.75 | 1.85 |
| 30 | 0.80 | 0.92 | 1.00 | 1.10 | 1.15 | 1.25 | 1.32 | 1.40 | 1.45 | 1.55 | 1.70 | 1.80 |
| 35 | 0.70 | 0.80 | 0.90 | **1.00** | 1.10 | 1.15 | 1.25 | 1.30 | 1.40 | 1.50 | 1.60 | 1.70 |
| 40 | 0.55 | 0.66 | 0.80 | 0.90 | 1.00 | 1.10 | 1.15 | 1.25 | 1.30 | 1.45 | 1.55 | 1.65 |
| 45 | 0.40 | 0.52 | 0.65 | 0.75 | 0.90 | 0.95 | 1.05 | 1.15 | 1.25 | 1.35 | 1.50 | 1.60 |
| 50 | 0.30 | 0.35 | 0.50 | 0.65 | 0.80 | 0.90 | 1.00 | 1.05 | 1.15 | 1.30 | 1.40 | 1.55 |
| 55 | – | – | 0.35 | 0.55 | 0.65 | 0.75 | 0.90 | 0.95 | 1.05 | 1.20 | 1.35 | 1.45 |
| 60 | – | – | – | 0.30 | 0.50 | 0.65 | 0.75 | 0.85 | 0.95 | 1.10 | 1.25 | 1.40 |

**Range handling**:
- Ambient below 20 °C: clamp to 20 °C. This is conservative, and a note is shown.
- Ambient above 60 °C, bar temperature above 120 °C, or a blank cell: blocked with an error ("outside DIN 43671 k2 range").
- Examples: IEC +35 K at 35 °C → k2(35, 70) = 1.10. US +65 °C over 40 °C → k2(40, 105) = 1.50.

**Actual ΔT (FR-025)**: compute the required k2 = k2(Ta, θ_perm) × Ib ÷ I_derated. Then invert along the Ta row (monotonic in bar temperature) to get θ_op, and ΔT_actual = θ_op − Ta. If the required k2 falls below the first value in the row, report "≤ (first bar temperature − Ta) K".

**Alternative**: the CDA exponent law (ΔT^0.61 × √(R ratio)). It agrees within about 3 % (k2(35, 105): table 1.55, formula 1.59), but the table is the cited DIN source.

## R3. Parallel bars K_parallel: Druseidt / DIN 43671 multi-bar ratings [V for 2–3 bars, E for 4]

**Decision**: K_parallel(n, w) = rating of n bars ÷ rating of 1 bar. The ratios come from the Druseidt AC multi-bar table (DIN 43671 basis, 35 °C / 75 °C, 10 mm bars, gap = bar thickness).

| w (mm) | 1 bar (A) | 2 bars (A) | 3 bars (A) | K2 | K3 |
|---|---|---|---|---|---|
| 40 | 840 | 1510 | 2070 | 1.798 | 2.464 |
| 50 | 1000 | 1770 | 2390 | 1.770 | 2.390 |
| 60 | 1155 | 2015 | 2690 | 1.745 | 2.329 |
| 80 | 1450 | 2470 | 3265 | 1.703 | 2.252 |
| 100 | 1745 | 2900 | 3815 | 1.662 | 2.186 |
| 120 | 2035 | 3350 | 4375 | 1.646 | 2.150 |
| 160 | 2700 | 4350 | 5500 | 1.611 | 2.037 |

- Bars narrower than 40 mm use the 40 mm values; bars wider than 160 mm use the 160 mm values. Values between table widths are interpolated linearly. Using the width-only values for 3 mm and 5 mm bars is marked [E].
- The docx's figures (2 bars ≈ 1.8, 3 bars ≈ 2.45) match the 40 mm row exactly. Wide bars carry less because of the AC proximity effect.
- **4 bars [E]**: K4 = K3 × (3.0 ÷ 2.45) = K3 × 1.2245. This is the docx's ratio (3.0 / 2.45). At 40 mm it gives 3.02, matching the docx's "4 bars ≈ 3.0×". A UI note says the value is extrapolated.
- DC uses the same values. That is conservative, since DC has no proximity effect.

## R4. Orientation and enclosure factors [E]

No primary source was found. The DIN rows assume edgewise bars in still interior air. Online calculators list "enclosed ventilated 0.80, non-ventilated 0.70", and an Annex K basis applies 20 % derating to flat bars. The IEC TR 60890 values are in the paid standard.

**Decision**: use conservative engineering defaults. The user can change each value, a "⚠ engineering default; verify by IEC TR 60890 / type test" note is shown, and task T0xx verifies them.

| Factor | Option | Default value |
|---|---|---|
| K_orientation | edgewise (vertical width) | 1.00 (DIN basis) |
| | flatwise (horizontal width) | 0.80 |
| K_enclosure | open / free-standing | 1.00 (DIN basis) |
| | ventilated enclosure | 0.80 |
| | non-ventilated / IP54+ | 0.70 |

## R5. Altitude K_alt [V-sec]

The basic ratings apply up to 1000 m (ANSI C37.20.1, Schneider FAQ). Published points are 0.98 at 2000 m (Eaton TechTopics) and 0.95 at 3600 m (GE, via ANSI C37). A slope of 2 % per 1000 m fits both: 1 − 0.02 × 1.0 = 0.98 and 1 − 0.02 × 2.6 = 0.948.

**Decision**: K_alt = 1 − 0.02 × max(0, h − h₀) / 1000, where h₀ = 1000 m for the US family and 2000 m for IEC (FR-031). The input is capped at 5000 m.

## R6. Imperial (US) bar sizes: fitted DIN model [E, fit verified]

There are no verified NEMA/UL imperial ampacity tables. A least-squares power law, ln I = c + a·ln A + b·ln p (A = area in mm², p = perimeter in mm), was fitted to each of the 8 DIN columns.
- Results: a ≈ 0.51 and b ≈ 0.36–0.44, which matches the classic Melsom–Booth A^0.5·p^0.39 form.
- Error against the 26 table rows: max 3.3 %, RMS ≤ 1.3 %.

| Column | c | a | b | max err |
|---|---|---|---|---|
| Cu AC bare | 1.8576 | 0.5093 | 0.3607 | 3.3 % |
| Cu AC paint | 1.9115 | 0.5080 | 0.3878 | 2.8 % |
| Cu DC bare | 1.6938 | 0.5101 | 0.4007 | 3.1 % |
| Cu DC paint | 1.7487 | 0.5108 | 0.4256 | 2.2 % |
| Al AC bare | 1.5607 | 0.5079 | 0.3738 | 2.4 % |
| Al AC paint | 1.6172 | 0.5070 | 0.4046 | 2.5 % |
| Al DC bare | 1.4537 | 0.5052 | 0.4035 | 3.1 % |
| Al DC paint | 1.5053 | 0.5041 | 0.4356 | 2.5 % |

**Decision**:
- The fit runs in code at module load from the transcribed table, so it stays traceable to the data. A unit test asserts both the coefficients and the ≤ 3.5 % row error.
- US imperial catalogue:
  - 1/8" × {1/2, 3/4, 1, 1½}
  - 1/4" × {1, 1½, 2, 3, 4, 5, 6}
  - 3/8" × {2, 3, 4, 5, 6}
  - 1/2" × {2, 3, 4, 5, 6, 8}
- The 1/2" thickness (12.7 mm) extrapolates beyond the 10 mm DIN maximum. A note says so.
- The US temperature basis is k2(40 °C ambient, 40 + ΔT), with ΔT ∈ {30, 50, 65}.
- The results page says: "UL 891 rise basis estimated from DIN 43671 physics data; listed equipment ratings are governed by manufacturer type tests."

**Alternatives**:
- Snap imperial sizes to the nearest metric row. This loses up to about 10 %.
- Pure current density. It is kept as the FR-029 cross-check, not as the primary method.

## R7. US current-density cross-check [V-sec]

NEC 366.23(A) uses 1000 A/in² (Cu) and 700 A/in² (Al) for bare bars in auxiliary gutters. The docx allows 700–750 A/in² for Al in switchboards. The check can be turned on or off, and for Al the user can choose 700 or 750. J is reported in A/in² and A/mm² (1 in² = 645.16 mm²).

## R8. Short-circuit thermal withstand: IEC 60865-1 / IEC 60949 adiabatic [V for constants]

- k = K·√ln((θf + β) ÷ (θi + β)), with Cu K = 226, β = 234.5 and Al K = 148, β = 228. These IEC 60949 / IEC 60364-5-54 Annex A constants check out: Cu 90 → 250 °C gives 143 and 30 → 250 °C gives 176, matching the docx's 143–176. Al gives 94.5–116, matching the docx's 94–116.
- θi is the permissible operating temperature (Ta + ΔT_perm), which is conservative.
- θf defaults to 200 °C, the IEC 60865-1 recommended maximum for bare Cu/Al during a short circuit [V-sec; verify task]. The user can choose 250 °C instead.
- Thermal equivalent current: I_th = I_k·√(m + n), with n = 1 (far from generator) and m = [e^{4·f·T_k·ln(κ−1)} − 1] ÷ [2·f·T_k·ln(κ−1)] (IEC 60865-1 Annex A eq. A.1). For DC, m = 0. This makes S_min = I_th·√T_k ÷ k.

## R9. Short-circuit mechanical withstand: IEC 60865-1 [V by reproduction]

- Peak current: i_p = κ·√2·I_k, with κ = 1.02 + 0.98·e^{−3/(X/R)} (IEC 60909-0). The alternative is the IEC 61439-1 Table 7 peak factor n: ≤ 5 kA → 1.5; 5–10 kA → 1.7; 10–20 kA → 2.0; 20–50 kA → 2.1; > 50 kA → 2.2.
- Force per metre, centre phase (three-phase): F′ = (μ₀/2π)·(√3/2)·i_p² ÷ a_m. For 1P/DC: F′ = (μ₀/2π)·i_p² ÷ a_m. Here a_m = a, with k12 = 1, which assumes phase spacing much larger than bar thickness; a warning is shown if a < 2 × the pack thickness.
- Bending stress: σ = V_σ·β·F′·l² ÷ (8·Z). V_σ = 1. β = 0.73 for a continuous beam with 2 or more spans (default), or 1.0 for a single simply supported span. Z = n·w·t² ÷ 6: the weak axis, with phases face-to-face, and no composite action from spacers, which is conservative.
- Pass when σ ≤ q·R_p0.2. q = 1.0 by default (elastic, conservative); q = 1.5 is the IEC 60865-1 plastic allowance for rectangular sections.
- R_p0.2 defaults [E, user can change]: Cu 250 N/mm² (Cu-ETP R290 minimum), Al 1350 = 60 N/mm², Al 6101-T61 = 103 N/mm².
- Maximum support span: l_max = √(8·Z·q·R_p0.2 ÷ (V_σ·β·F′)).
- **Validation**: with R_p0.2 = 300, q = 1, β = 0.73 and a = 100 mm, the formula reproduces the Druseidt support-distance table.
  - 1×40×10 at i_p 42 kA → 849 mm (table: 850).
  - 1×100×10 at 84 kA → 670 mm (table: 670).
  - 2×100×10 at 84 kA → 948 mm (table: 980). The table credits spacers, so ours is 3 % conservative.
  - Values where the support itself governs (the flat 400/340/290/220 tail) are out of scope, because insulator strength is not modelled.

## R10. Neutral and PE

- **Neutral**: the current is Ib × {50, 100, 200} % ÷ 100. The neutral is sized with the same engine and the same family/finish. A 50 % neutral is allowed only for 3P+N; at 200 % a note about harmonics is shown.
- **PE**:
  - S_PE,min = max(I_th·√t ÷ k_PE, Table 54.2 rule). k_PE uses θi = ambient and θf = 200 °C (Cu at 30 °C → 159 and Al → 105, which match IEC 60364-5-54 Table A.54.5 for bare conductors).
  - IEC 60364-5-54 Table 54.2 rule: S ≤ 16 → S; 16 < S ≤ 35 → 16; S > 35 → S/2, where S is the phase cross-section.
  - The PE bar is the smallest single catalogue bar with area ≥ S_PE,min.
  - US results add a note: "verify ground bus per UL 891 / NEC 250.122 for the equipment".

## R11. Losses, impedance and voltage drop

- R_dc(θ) = ρ20·(1 + α·(θ − 20)) ÷ (n·w·t). Cu: ρ20 = 0.017241, α = 0.00393. Al 1350: ρ20 = 0.02826. Al 6101: ρ20 = 0.03025. α(Al) = 0.00403.
- R_ac/R_dc = (I_DC ÷ I_AC)² for the base single bar in the same finish. This assumes equal heat dissipation, so the column ratio gives the skin-effect resistance ratio. Example: 100×10 Cu bare → (1600/1490)² = 1.153. For multiple bars it is applied per bar, and the extra proximity loss is not captured (a note says so).
- θ_op = Ta + ΔT_actual.
- X_L = 2πf·2×10⁻⁷·ln(GMD ÷ GMR). GMD = a·∛2 for flat three-phase, or a for 1P. GMR = 0.2235·(w + T_pack), where T_pack = n·t + (n − 1)·gap (rectangle GMR approximation).
- ΔV:
  - 3P / 3P+N: √3·I·L·(R cos φ + X sin φ)
  - 1P AC: 2·I·L·(R cos φ + X sin φ)
  - DC: 2·I·L·R_dc
- %VD = ΔV ÷ V × 100, with a warning above 1 % (FR-024). The default PF is 0.85.
- Losses: P′ = I²·R_ac per conductor. Total = n_cond·P′·L, where n_cond = 3 (3P / 3P+N, balanced neutral ≈ 0) or 2 (1P / DC).

## R12. Clearances (FR-027)

- **IEC 61439-1 Table 1** (by rated impulse withstand voltage U_imp; pollution degree 3, inhomogeneous field): 2.5 kV → 1.5 mm; 4 kV → 3.0 mm; 6 kV → 5.5 mm; **8 kV → 8.0 mm [V-sec, Schneider FAQ]**; 12 kV → 14 mm [E-verify]. The default U_imp is 8 kV.
- **UL 891 (through air / over surface)**: 0–150 V → ½" / ¾"; 151–300 V → ¾" / 1¼"; **301–600 V → 1" / 2" [V-sec, multiple secondary sources]**. Verification task: confirm the table number and values against the licensed copy.
- **Check**: the clear gap between phase packs is a − T_pack. If it is less than the minimum clearance, show a warning.

## R13. Arithmetic and architecture

- Native `number`, per ADR-007. There are no long iterative accumulations. Boundary comparisons (I_derated ≥ Ib, σ ≤ limit, S ≥ S_min) use ε = 1e-9.
- Pattern: the same as 013/012. That means pure modules in `lib/calculations/busbar/`, Zod validation, a Zustand persist store plus a separate history key, shadcn components, a jsPDF generator, `app/busbar-sizing/`, and nav entries in the Design & Installation category.
- No new dependencies. The SVG is hand-built in JSX.
