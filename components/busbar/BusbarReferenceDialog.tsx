'use client'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { BookOpen } from 'lucide-react'
import { BUSBAR_FORMULAS, BUSBAR_REFERENCES } from '@/lib/pdfGenerator.busbar'

const th = 'pb-1 pr-3 text-left text-muted-foreground font-normal'
const td = 'py-1 pr-3'

/** Methods, data sources, engineering defaults and limits (FR-018) */
export default function BusbarReferenceDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><BookOpen className="h-4 w-4 mr-2" /> Reference</Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Busbar sizing reference</DialogTitle></DialogHeader>
        <Tabs defaultValue="method">
          <TabsList className="flex flex-wrap h-auto">
            <TabsTrigger value="method">Method</TabsTrigger>
            <TabsTrigger value="sc">Short circuit</TabsTrigger>
            <TabsTrigger value="data">Data sources</TabsTrigger>
            <TabsTrigger value="limits">Limits &amp; [E]</TabsTrigger>
          </TabsList>

          <TabsContent value="method" className="space-y-3 text-sm">
            <p>
              Each standard bar is rated from the DIN 43671 (copper) / DIN 43670 (aluminium) tables at 35 °C air and 65 °C bar
              temperature, edgewise, still interior air. The rating is then corrected for your conditions:
            </p>
            <ul className="list-disc pl-5 space-y-1 font-mono text-xs">
              {BUSBAR_FORMULAS.map((f) => <li key={f}>{f}</li>)}
            </ul>
            <p>
              The calculator searches the catalogue from the smallest total cross-section upwards (ties: fewer bars, then the
              narrower bar) and recommends the first arrangement that carries Ib and — if a fault current is entered — passes
              both short-circuit checks at your support span. If short-circuit forces it to a larger bar, the result is flagged.
            </p>
            <p>
              <strong>US mode</strong> uses inch bar sizes rated with a power-law fit to the DIN data (max error 3.3 % against
              the table) at the UL 891 rise you choose over 40 °C ambient. The optional density check compares with the
              traditional 1000 A/in² (Cu) / 700–750 A/in² (Al) rule.
            </p>
          </TabsContent>

          <TabsContent value="sc" className="space-y-3 text-sm">
            <p><strong>Thermal</strong> — IEC 60865-1 thermal equivalent current I_th = I_k·√(m + n) with n = 1 (far from generator); S_min = I_th·√t / k. k uses the IEC 60949 constants (Cu K = 226, β = 234.5; Al K = 148, β = 228) from the permissible operating temperature to the chosen limit (200 °C recommended).</p>
            <p><strong>Mechanical</strong> — IEC 60865-1: F′ = 2×10⁻⁷ × (√3/2) × i_p² / a for the centre phase; σ = β·F′·l²/(8Z) with Z = n·w·t²/6 (bars face-to-face, no spacer credit); pass when σ ≤ q·Rp0.2. The maximum span solves the same equation for l.</p>
            <p>With Rp0.2 = 300 N/mm², q = 1, β = 0.73 and a = 100 mm the method reproduces the Druseidt support-distance table (e.g. 1 × 100 × 10 mm at i_p 84 kA → 670 mm).</p>
          </TabsContent>

          <TabsContent value="data" className="space-y-3 text-sm">
            <table className="w-full">
              <thead><tr><th className={th}>Data</th><th className={th}>Source</th></tr></thead>
              <tbody>
                <tr><td className={td}>Single-bar ratings (26 sizes, Cu/Al, AC/DC, bare/painted)</td><td className={td}>DIN 43671 / 43670 via Druseidt Catalogue 4</td></tr>
                <tr><td className={td}>Temperature factor k2</td><td className={td}>DIN 43671 k2 table (EM catalogue Annex-1)</td></tr>
                <tr><td className={td}>2- and 3-bar ratios</td><td className={td}>DIN 43671 multi-bar data (Druseidt)</td></tr>
                <tr><td className={td}>Peak factor n</td><td className={td}>IEC 61439-1 Table 7</td></tr>
                <tr><td className={td}>Clearances</td><td className={td}>IEC 61439-1 Table 1; UL 891 spacings</td></tr>
                <tr><td className={td}>Altitude</td><td className={td}>ANSI C37.20.1 (≈ 2 % per 1000 m)</td></tr>
              </tbody>
            </table>
            <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
              {BUSBAR_REFERENCES.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </TabsContent>

          <TabsContent value="limits" className="space-y-3 text-sm">
            <p>Values marked <strong>[E]</strong> are conservative engineering defaults, editable or visible in the breakdown, to be confirmed against licensed standards or manufacturer data:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Flat-mounted orientation 0.80; ventilated enclosure 0.80; sealed enclosure 0.70</li>
              <li>4 bars per phase = 3-bar ratio × 3.0/2.45</li>
              <li>Al 6101-T61 = E-Al rating × √(57/61)</li>
              <li>Rp0.2 defaults: Cu 250, Al 6101-T61 103, Al 1350 60 N/mm²</li>
              <li>UL 891 spacings and IEC Table 1 rows other than 8 kV</li>
            </ul>
            <p>Out of scope: prefabricated busway (see the Voltage Drop calculator), MV / outdoor tubular bus, insulator strength, joint design, resonance.</p>
            <p className="text-muted-foreground text-xs">An assembly must still be verified per IEC 61439-1 (test, comparison or calculation per IEC TR 60890) or by UL 891 listing.</p>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
