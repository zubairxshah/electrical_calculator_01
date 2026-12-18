/** Engineering tooltip texts (FR-030) */
export const TIPS = {
  standard:
    'IEC: ratings from DIN 43671/43670 tables with IEC 61439-1 temperature-rise limits. US: UL 891 temperature-rise basis (rise over 40 °C ambient), with the traditional NEC 366.23 current-density check as an option.',
  skin:
    'Skin effect: AC current crowds toward the surface of a conductor, raising its effective resistance. The DIN AC column already includes it up to 60 Hz; DC ratings are slightly higher for wide bars.',
  proximity:
    'Proximity effect: nearby AC conductors distort each other’s current distribution. That is why 2, 3 or 4 bars per phase carry less than 2×, 3× or 4× one bar — especially for wide bars.',
  emissivity:
    'Emissivity: how well a surface radiates heat. Bare, partly oxidised copper ≈ 0.4 and aluminium ≈ 0.35; painted or matte-black bars ≈ 0.9 and run cooler at the same current.',
  deltaT:
    'Temperature rise (ΔT): bar temperature minus ambient. IEC 61439-1 limits depend on the materials touching the bar; UL 891 uses +65 °C over 40 °C ambient (+30 °C / +50 °C for unplated / plated joints).',
  maxBarTemp:
    'The hottest the bar may run. It is limited by what touches it: PVC cable lugs 70 °C, XLPE cables 90 °C, bolted bare or plated joints about 105 °C. A hotter room leaves less headroom, so the bar carries less current.',
  k2: 'DIN 43671 factor k2 corrects the table rating (35 °C air, 65 °C bar) to other air and bar temperatures.',
  orientation:
    'Edgewise (width vertical) bars cool best by natural convection — the DIN tables assume this. Flat-mounted bars trap heat and are derated.',
  enclosure:
    'Enclosures raise the internal air temperature. Defaults (0.80 ventilated, 0.70 sealed) are conservative engineering values — verify by IEC TR 60890 or type test.',
  adiabatic:
    'Adiabatic k factor: during a short fault no heat escapes, so S_min = I·√t / k. k depends on the material and the start and end temperatures (IEC 60865-1 / IEC 60949).',
  peak:
    'Peak short-circuit current i_p = n × I_k. n comes from IEC 61439-1 Table 7, from κ = 1.02 + 0.98·e^(−3/(X/R)) (IEC 60909), or a value you enter.',
  span:
    'Support (insulator) spacing: electrodynamic force between phases bends the bar between supports. Shorter spans or a stiffer bar keep the stress below the yield limit (IEC 60865-1).',
  plastic:
    'q = 1 keeps the bar elastic (conservative). IEC 60865-1 allows q = 1.5 for rectangular bars, accepting a small permanent deformation.',
  density:
    'Traditional US rule of thumb: 1000 A/in² for copper and 700–750 A/in² for aluminium (NEC 366.23(A) for auxiliary gutters). UL 891 sizing is by temperature rise and may exceed it.',
  clearance:
    'Minimum clearance in air: IEC 61439-1 Table 1 by rated impulse withstand voltage (8 kV → 8 mm); UL 891 by voltage class (301–600 V → 1 in through air, 2 in over surface).',
  neutral:
    'Neutral: 100 % for normal loads; 50 % allowed for large balanced loads; 200 % for triplen-harmonic-rich loads (IT, LED, VFD).',
} as const
