'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { AmpacityResult, ShortCircuitResult } from '@/types/busbar'
import { lengthLabel } from '@/lib/calculations/busbar/format'
import InfoTip from './InfoTip'
import { TIPS } from './tooltips'

function Row({ k, v, ok }: { k: string; v: string; ok?: boolean }) {
  return (
    <div className="flex justify-between gap-3 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className={`font-mono text-right ${ok === undefined ? '' : ok ? 'text-green-700 dark:text-green-400' : 'text-destructive'}`}>{v}</span>
    </div>
  )
}

export default function ShortCircuitCard({ sc, rating, supportSpan }: { sc: ShortCircuitResult | null; rating: AmpacityResult; supportSpan: number }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-1">Short-circuit withstand <InfoTip text={TIPS.adiabatic} /></CardTitle>
      </CardHeader>
      <CardContent>
        {!sc || !sc.checked ? (
          <p className="text-sm text-muted-foreground">
            Not checked — enter the prospective short-circuit current. Need it first? Use the{' '}
            <Link href="/short-circuit" className="underline">Short Circuit calculator</Link>.
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium mb-1">Thermal (IEC 60865-1, adiabatic)</p>
              <Row k="Thermal equivalent I_th" v={`${sc.ithKA.toFixed(2)} kA (m ${sc.m.toFixed(4)})`} />
              <Row k={`k (${sc.thetaI} → ${sc.thetaF} °C)`} v={`${sc.kFactor.toFixed(1)} A·√s/mm²`} />
              <Row k="S_min = I_th·√t / k" v={`${sc.sMinMm2.toFixed(0)} mm²`} />
              <Row k="Actual cross-section" v={`${rating.arrangement.totalAreaMm2.toFixed(0)} mm²`} ok={sc.thermalPass} />
            </div>
            <div>
              <p className="text-sm font-medium mb-1 flex items-center gap-1">Mechanical (IEC 60865-1) <InfoTip text={TIPS.span} /></p>
              <Row k="Peak current i_p" v={`${sc.ipKA.toFixed(1)} kA (κ ${sc.kappa.toFixed(3)})`} />
              <Row k="Force between phases F′" v={`${sc.forcePerM.toFixed(0)} N/m`} />
              <Row k="Section modulus Z" v={`${sc.zMm3.toFixed(0)} mm³`} />
              <Row k="Bending stress σ" v={`${sc.stress.toFixed(1)} / ${sc.permissibleStress.toFixed(0)} N/mm²`} ok={sc.mechanicalPass} />
              <Row k="Max support span" v={lengthLabel(sc.maxSpanMm)} ok={sc.maxSpanMm >= supportSpan} />
              <p className="text-xs text-muted-foreground mt-2">
                Entered span {lengthLabel(supportSpan)}. Insulator cantilever strength is not checked — use the support manufacturer&apos;s data.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
