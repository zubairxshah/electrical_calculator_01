# Feature Specification: Busbar Sizing Calculator (LV Panels & Switchboards)

**Feature Branch**: `016-busbar-sizing`
**Created**: 2026-12-17
**Status**: Draft
**Input**: User description: "Busbar Sizing Calculator. Act as a Senior Electrical Engineer and Full-Stack Web Developer. Build a responsive, professional-grade Busbar Sizing Calculator web application for an electrical engineering website. The tool must accurately size Copper (Cu) and Aluminum (Al) rectangular busbars for Low Voltage (LV) panels and switchboards, accounting for thermal limits, temperature rise, environmental derating, installation orientation, and short-circuit withstand capacity across both International (IEC) and US (NEC/UL/IEEE) standards."

## Clarifications

### Session 2026-12-17

- Q: How is the continuous current rating (ampacity) obtained? → A: Published tables with correction factors. IEC uses DIN 43671-style data and factors; US uses the UL 891 65 K rise basis with an NEC 366.23 current-density cross-check (FR-006–FR-009). No heat-balance model.
- Q: How deep is the short-circuit check? → A: Thermal (adiabatic I²t) and mechanical (IEC 60865-1 force, bending stress, maximum support span), applied to both standard families (FR-011–FR-013).
- Q: Which secondary outputs are in the first release? → A: All four: neutral and PE bar sizing, losses and voltage drop, the Cu vs Al comparison, and the PDF report with history (FR-014–FR-016, FR-019, FR-020).
- Q: The shared Google AI Mode link could not be fetched. → A: The user supplied its content as `xyz/Busbar_Sizing_Calculator_Prompt.docx`. Its extra requirements are folded in as FR-023 to FR-031: system voltage and power factor, 3P / 3P+N / 1P-DC phase configuration, the temperature-rise option sets, automatic SC upsizing with a flag, voltage drop from R_ac and X_L with a warning above 1 %, the SVG cross-section with clearances, metric/imperial unit switching with dual-unit output, the actual ΔT estimate, and tooltips.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Size a busbar for a design current (Priority: P1)

A panel designer enters the design (load) current, conductor material (Cu or Al), the standard family (IEC or NEC/UL), ambient temperature, permitted temperature rise, the bar arrangement (bars per phase, edgewise or flatwise), and the enclosure condition. The calculator recommends the smallest standard rectangular bar size (width × thickness × number of bars per phase) whose derated current rating meets or exceeds the design current, and shows the utilisation (design current ÷ derated rating).

**Why this priority**: Selecting the bar cross-section for continuous current is the core reason anyone uses a busbar calculator; every other check builds on the selected size.

**Independent Test**: Enter 1600 A, copper, IEC, 35 °C ambient, +35 K rise, edgewise, ventilated enclosure; the tool returns a standard bar arrangement with a derated rating ≥ 1600 A and lists every correction factor applied.

**Acceptance Scenarios**:

1. **Given** a design current and default conditions, **When** the user calculates, **Then** the smallest standard arrangement whose derated rating ≥ design current is recommended, with its base rating, each correction factor, the derated rating and the utilisation percentage.
2. **Given** the same inputs with aluminium selected, **When** the user calculates, **Then** a larger cross-section is recommended than for copper.
3. **Given** the NEC/UL standard family, **When** the user calculates, **Then** the rating is based on the US current-density / temperature-rise basis and the result cites the US references used.
4. **Given** a design current that no standard arrangement in the catalogue can carry, **When** the user calculates, **Then** the tool says so and suggests the largest available arrangement and the alternatives (more bars per phase, copper instead of aluminium, a lower-loss arrangement).

---

### User Story 2 - Check short-circuit withstand (Priority: P1)

The designer enters the prospective short-circuit current (kA rms) and its duration (s), plus the peak factor or X/R ratio. The calculator checks the selected (or a user-chosen) busbar for thermal withstand (minimum cross-section for the fault energy) and for mechanical withstand (electrodynamic force between phases against the bar's bending strength at the chosen support spacing), and reports pass/fail with margins.

**Why this priority**: A bar that carries the load current but fails under fault is unsafe; panel type tests (IEC 61439, UL 891) require both checks, so a design is not complete without them.

**Independent Test**: For a selected 2 × 100 × 10 mm Cu arrangement, enter 50 kA for 1 s, phase spacing 100 mm, support spacing 500 mm; the tool reports the minimum thermal cross-section, peak current, force per unit length, bending stress versus permissible stress, and the maximum support spacing that passes.

**Acceptance Scenarios**:

1. **Given** a fault current, duration and selected bar, **When** the user calculates, **Then** the minimum cross-section for thermal withstand is shown and compared to the bar's actual cross-section with pass/fail.
2. **Given** phase centre spacing and support (insulator) spacing, **When** the user calculates, **Then** the peak short-circuit current, force per metre, bending stress and the permissible stress are shown with pass/fail, plus the maximum support spacing that would pass.
3. **Given** a thermal or mechanical failure, **When** results appear, **Then** the tool proposes the next arrangement or support spacing that passes.
4. **Given** the user enters no fault data, **When** the user calculates, **Then** sizing (US1) still completes and the short-circuit section shows "not checked".

---

### User Story 3 - Environmental and installation derating detail (Priority: P2)

The designer adjusts the factors that reduce a bar's rating: ambient temperature, permitted final temperature / temperature rise, altitude, enclosure type (open air, ventilated, non-ventilated / IP-rated), bar orientation (edgewise vertical vs flatwise horizontal), surface finish (bare vs painted/darkened), bars per phase and their spacing, and AC frequency (skin effect for wide multi-bar arrangements). Each factor is shown with its value and source so a checker can audit the result.

**Why this priority**: Correct factors make the difference between an adequate and an overheating bar, but sensible defaults already give a usable answer in US1.

**Independent Test**: Change ambient from 35 °C to 50 °C and orientation from edgewise to flatwise; the derated rating drops and the factor table shows both changed factors with their references.

**Acceptance Scenarios**:

1. **Given** any change to an environmental input, **When** the result refreshes, **Then** the factor table shows each factor value, the input that produced it, and its reference.
2. **Given** altitude above 2000 m, **When** calculated, **Then** an altitude factor below 1.0 is applied and a note explains it.
3. **Given** inputs outside the supported range (e.g. ambient > 60 °C, rise that makes final temperature exceed the material limit), **When** calculated, **Then** the tool blocks or warns with a clear message rather than extrapolating silently.

---

### User Story 4 - Neutral & PE bar, losses and voltage drop (Priority: P3)

The designer sees a recommended neutral bar (full or a chosen percentage of the phase bar, with an upsize prompt for harmonic-rich loads) and protective earth bar (sized from fault current and duration), plus the power loss per metre and per run length and the voltage drop over a given busbar length.

**Why this priority**: Useful for completing the panel bill of materials and heat-dissipation budget, but secondary to phase bar sizing and fault checks.

**Independent Test**: With a 1600 A three-phase result, 2 m run length and 100 % neutral, the tool lists the neutral and PE bar sizes, loss in W/m and W total, and voltage drop in V and %.

**Acceptance Scenarios**:

1. **Given** a sized phase bar, **When** the user chooses a neutral percentage (50 / 100 / 200 %), **Then** a neutral bar size is recommended for that current.
2. **Given** fault current and duration, **When** calculated, **Then** a PE bar size meeting the thermal fault requirement is recommended.
3. **Given** a run length, **When** calculated, **Then** losses (W/m, total W for all phases) and voltage drop (V, %) at the design current and operating temperature are shown.

---

### User Story 5 - Report, comparison and history (Priority: P3)

The designer exports a PDF calculation report (inputs, selected arrangement, factor table, short-circuit checks, references, assumptions), compares Cu vs Al side by side for the same duty, and reopens recent calculations from a history list stored on their device.

**Why this priority**: Matches the other ElectroMate calculators and lets designers hand results to checkers and clients.

**Independent Test**: After a calculation, export the PDF and confirm every on-screen value is present; reload the page and reopen the calculation from history.

**Acceptance Scenarios**:

1. **Given** a completed calculation, **When** the user exports, **Then** a PDF with inputs, results, factor table, short-circuit checks, references and disclaimer downloads.
2. **Given** a completed calculation, **When** the user opens the comparison, **Then** Cu and Al recommendations for the same inputs appear side by side (size, weight per metre, losses).
3. **Given** past calculations, **When** the user opens history, **Then** the last 20 calculations are listed and any one can be restored.

---

### Edge Cases

- Design current ≤ 0, non-numeric, or above the largest catalogue arrangement (e.g. > 6300 A Cu): validation message or "no standard size" result with alternatives.
- Final bar temperature (ambient + rise) exceeds the limit for the insulation/support materials in contact (default 105 °C for bare bars in assemblies, lower when touching PVC): warning.
- Aluminium with bolted joints: advisory note on joint treatment and contact surfaces.
- Short-circuit duration > 3 s or < 0.01 s: outside the adiabatic model range; warning.
- Phase spacing smaller than bar width (physically impossible geometry): validation error.
- More than 4 bars per phase: blocked (correction for AC current sharing not reliable); suggest a larger bar instead.
- DC systems: no skin effect; frequency input disabled; a note applies.
- Switching standard family after a calculation: results recalculate on the new basis; inputs that do not apply are hidden, not lost.

## Requirements *(mandatory)*

### Functional Requirements

**Inputs**
- **FR-001**: Users MUST be able to choose the standard family: IEC (IEC 61439-1/-2, IEC 60865-1, DIN 43671 rating data) or US (UL 891 / UL 67, NEC 366 / 408, IEEE C37.20.1 / IEEE 605 references).
- **FR-002**: Users MUST be able to enter design current Ib (A), system voltage (V), current type (AC/DC), phase configuration (3P, 3P+N, 1P/DC), frequency (50/60 Hz for AC), and conductor material (Cu ETP C11000 ≈ 100 % IACS; Al 6101-T61 ≈ 57 % IACS or 1350 ≈ 61 % IACS).
- **FR-003**: Users MUST be able to enter ambient temperature (°C), permitted temperature rise (K) or final temperature (°C), altitude (m), enclosure type (open/ventilated/non-ventilated), orientation (edgewise / flatwise), surface (bare / painted), bars per phase (1–4) and the gap between parallel bars.
- **FR-004**: Users MUST be able to enter short-circuit data: prospective fault current (kA rms), duration (s), and either peak factor or X/R ratio; phase centre spacing (mm) and support span (mm).
- **FR-005**: The tool MUST offer temperature-rise choices per family. IEC 61439-1: +35 K (to 70 °C), +55 K (to 90 °C) and +70 K (to 105 °C, bare or plated joints). UL 891 / IEEE: +30 °C (unplated bolted joints), +50 °C (silver- or tin-plated joints) and +65 °C (over 40 °C ambient). It MUST also give defaults per family (IEC: 35 °C ambient, +35 K; US: 40 °C ambient, +65 °C) and show which defaults are in use.

**Ampacity & sizing**
- **FR-006**: The tool MUST hold a catalogue of standard rectangular bar sizes (metric: the 26 DIN 43671/43670 sizes, 12×2 to 200×10 mm; US: 22 inch sizes, 1/8" × 1/2" to 1/2" × 8") with base continuous ratings for Cu and Al at the reference conditions of the chosen standard family.
- **FR-007**: The tool MUST compute the derated rating as base rating × product of correction factors (ambient/rise, altitude, enclosure, orientation, surface, bars-per-phase/AC skin effect) and show each factor.
- **FR-008**: The tool MUST recommend the smallest arrangement (lowest total cross-section, ties broken by fewer bars) whose derated rating ≥ design current and report utilisation %.
- **FR-009**: For the US family the tool MUST also report the current density (A/in² and A/mm²) and compare it with the conventional limits (Cu 1000 A/in², Al 700 A/in² per NEC 366.23 for gutters, and the UL 891 temperature-rise basis), flagging when a size passes one basis but not the other.
- **FR-010**: Users MUST be able to override the recommendation by picking any catalogue arrangement and see its full check.

**Short-circuit withstand**
- **FR-011**: The tool MUST compute minimum cross-section for thermal withstand S_min = I·√t / k, with k from material and initial/final temperatures (IEC 60865-1 / IEC 60949 adiabatic basis), and compare it with the actual cross-section.
- **FR-012**: The tool MUST compute peak current (from peak factor or from X/R per IEC 60909 κ), electrodynamic force per metre between phases (IEC 60865-1, conservative simplifications: shape factor k12 = 1, no spacer composite action, sub-conductor forces not modelled, with a warning when spacing is small), bending stress at the chosen support span, and compare it with the permissible stress of the material (yield-based, with plasticity factor).
- **FR-013**: The tool MUST report the maximum support span that passes mechanically and recommend a passing arrangement or span when a check fails.

**Auxiliary results**
- **FR-014**: The tool MUST recommend neutral bar size for a chosen neutral percentage (50/100/200 %) and PE bar size from the fault thermal requirement (IEC 60364-5-54 adiabatic / UL 891 & NEC 250.122 guidance for US).
- **FR-015**: The tool MUST calculate AC resistance at operating temperature, power loss per metre and total, and voltage drop for a user-entered run length.
- **FR-016**: The tool MUST provide a Cu vs Al comparison for the same inputs (size, mass per metre, losses, short-circuit margins).

**Output & UX**
- **FR-017**: Results MUST show pass/fail status for ampacity, temperature, thermal short-circuit and mechanical short-circuit, with warnings for out-of-range inputs.
- **FR-018**: Every result MUST cite the standard clause/table it relies on, and the page MUST include a reference guide explaining methods, assumptions and limits.
- **FR-019**: Users MUST be able to export a PDF calculation report containing inputs, results, factors, checks, references and a disclaimer.
- **FR-020**: The tool MUST keep the last 20 calculations on the user's device and allow restoring any of them.
- **FR-021**: The tool MUST be usable on phone, tablet and desktop widths and reachable from the site navigation (Design & Installation category) alongside related tools.
- **FR-022**: The tool MUST offer a link to the existing Short Circuit calculator for users who need to determine the prospective fault current first.
- **FR-023**: When the thermally sized arrangement is smaller than the short-circuit S_min, or fails the mechanical check at the entered support span, the tool MUST upsize automatically to the smallest passing arrangement. It MUST flag the result "Upsized due to Short-Circuit Thermal Withstand" or "Upsized due to Short-Circuit Mechanical Withstand".
- **FR-024**: Voltage drop MUST use the AC impedance (R_ac at operating temperature, and X_L from the phase spacing and bar geometry) with a user power factor (default 0.85). The tool MUST warn when %VD > 1 %.
- **FR-025**: The tool MUST estimate the actual temperature rise at the design current (ΔT_actual ≤ permissible ΔT) and display it.
- **FR-026**: Outputs MUST show the recommended size in both mm and inch (e.g. 2 × (80 × 10 mm) Cu ≈ 2 × (3" × 3/8")). They MUST also show total cross-section in mm² and in², and mass in kg/m and lb/ft.
- **FR-027**: The tool MUST render a cross-section diagram of the selected arrangement: L1, L2, L3, N (when 3P+N) and PE, with bar dimensions, the air gap between parallel bars (default = bar thickness), the phase centre spacing, and the minimum phase-to-phase and phase-to-earth clearances (IEC 61439-1 Table 1 by rated impulse voltage; UL 891 spacings by voltage class), with a warning when the entered spacing gives less than the minimum clearance.
- **FR-028**: Input units MUST switch with the standard family (IEC: mm, °C, m; US: in, °F, ft), with conversion preserving entered values. Results MUST show both unit systems.
- **FR-029**: The tool MUST offer an on/off US current-density check (Cu 1000 A/in²; Al 700 or 750 A/in²) alongside the UL 891 temperature-rise sizing.
- **FR-030**: The tool MUST provide '?' tooltips explaining skin effect, proximity effect, emissivity, temperature rise (ΔT), IEC vs UL 891 rating basis, the adiabatic k factor and support spacing.
- **FR-031**: Altitude derating MUST apply above 1000 m (3300 ft) for the US family and above 2000 m for the IEC family.

### Key Entities

- **Busbar Input**: standard family, system, frequency, material, design current, ambient, temperature rise / final temperature, altitude, enclosure, orientation, surface, bars per phase, bar gap, fault current, duration, peak factor / X/R, phase spacing, support span, neutral %, run length.
- **Bar Size (catalogue entry)**: width, thickness, cross-section, material, base rating (DC and AC by bars-per-phase), standard family, mass per metre.
- **Correction Factor**: name, value, driving input, reference.
- **Sizing Result**: selected arrangement, base rating, factors, derated rating, utilisation, current density, final temperature estimate, status.
- **Short-Circuit Result**: S_min, peak current, force per metre, bending stress, permissible stress, maximum span, pass/fail.
- **Auxiliary Result**: neutral bar, PE bar, AC resistance, losses, voltage drop.
- **Calculation Record**: timestamp, inputs, summary result (history).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For the reference cases in the plan's verification set, recommended base ratings match the published table values (DIN 43671 / manufacturer data for IEC; UL/NEC density basis for US) within ±2 %.
- **SC-002**: Thermal short-circuit minimum cross-sections match hand calculations within ±1 %, and mechanical stress results match worked examples from IEC 60865-1 / published references within ±5 %.
- **SC-003**: A designer can go from opening the page to a recommended size with short-circuit checks in under 2 minutes using defaults.
- **SC-004**: 100 % of displayed results carry a reference to the standard or data source used.
- **SC-005**: Results update within 1 second of an input change on a mid-range phone.
- **SC-006**: The PDF report reproduces 100 % of on-screen inputs and results.

## Assumptions

- Scope is LV (≤ 1000 V AC / 1500 V DC) rectangular bars inside panels, switchboards and MCCs. Prefabricated busway/busbar trunking is out of scope (covered by the Voltage Drop calculator); outdoor substation tubular bus is out of scope.
- IEC base ratings use DIN 43671-type data (35 °C ambient, 65 °C bar temperature, edgewise, painted/bare, indoor still air) as the industry-standard reference used with IEC 61439 design verification by calculation; final verification of an assembly still requires type testing or IEC 61439-1 clause 10.10 rules.
- US ratings use the UL 891 / UL 67 temperature-rise basis (65 °C rise over 40 °C ambient for switchboards) with conventional current-density cross-checks; manufacturer data governs listed equipment.
- Conductor properties at 20 °C: Cu ETP C11000 at 100 % IACS (ρ = 0.017241 Ω·mm²/m, α = 0.00393/K); Al 6101-T61 at 57 % IACS (ρ ≈ 0.03025 Ω·mm²/m); Al 1350 at 61 % IACS (ρ ≈ 0.02826 Ω·mm²/m, α = 0.00403/K).
- The tool is a design aid; results carry a disclaimer that a qualified engineer must verify them.
- No user accounts; history is stored locally on the device.

## Out of Scope

- Busway / busbar trunking selection (existing Voltage Drop tool covers busway impedance).
- Medium/high voltage busbars, tubular or outdoor bus (IEEE 605 full heat-balance outdoor model).
- Finite-element thermal modelling, resonance/natural-frequency (dynamic) analysis of supports.
- Joint/bolt design, insulator selection catalogues, pricing.
