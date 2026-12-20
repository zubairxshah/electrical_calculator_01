'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { AuxiliaryResult, BusbarInput, ClearanceResult } from '@/types/busbar'
import { arrangementLabel, lengthLabel } from '@/lib/calculations/busbar/format'
import { mToFt } from '@/lib/calculations/busbar/units'

function Row({ k, v, bad }: { k: string; v: string; bad?: boolean }) {
  return (
    <div className="flex justify-between gap-3 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className={`text-right ${bad ? 'text-destructive font-medium' : ''}`}>{v}</span>
    </div>
  )
}

export default function AuxiliaryCard({ aux, clearance, input }: { aux: AuxiliaryResult; clearance: ClearanceResult; input: BusbarInput }) {
  const n = aux.neutral
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Neutral, earth, losses &amp; voltage drop</CardTitle></CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-2">
        <div>
          <Row k="Neutral bar" v={n ? (n.rating ? `${n.pct} % → ${arrangementLabel(n.rating, input.material).primary}` : `${n.pct} %: no standard size`) : 'no neutral'} bad={!!n && !n.rating} />
          <Row
            k="PE / earth bar"
            v={aux.pe.size ? `${aux.pe.size.system === 'imperial' ? aux.pe.size.labelImperial : aux.pe.size.label} (≥ ${aux.pe.sMinMm2.toFixed(0)} mm², ${aux.pe.governedBy === 'adiabatic' ? 'adiabatic' : 'Table 54.2'})` : `≥ ${aux.pe.sMinMm2.toFixed(0)} mm² — no single bar`}
            bad={!aux.pe.size}
          />
          <Row k="Bar temperature at Ib" v={`${aux.deltaTBelowTable ? '≤ ' : ''}${aux.thetaOp.toFixed(1)} °C (ΔT ${aux.deltaTActual.toFixed(1)} K)`} />
          {aux.density && (
            <Row k="Current density" v={`${aux.density.aPerIn2.toFixed(0)} A/in² (${aux.density.aPerMm2.toFixed(2)} A/mm²) / ${aux.density.limit}`} bad={!aux.density.pass} />
          )}
          <Row k="Clearance required" v={`${lengthLabel(clearance.phaseToPhaseMm)} (${clearance.basis})`} />
          {clearance.overSurfaceMm !== null && <Row k="Creepage over surface" v={lengthLabel(clearance.overSurfaceMm)} />}
          <Row k="Gap between phases" v={lengthLabel(clearance.actualGapMm)} bad={!clearance.pass} />
        </div>
        <div>
          <Row k="R_dc at operating temp." v={`${(aux.rdcOhmPerM * 1e6).toFixed(2)} µΩ/m`} />
          <Row k="R_ac / R_dc" v={aux.racRatio.toFixed(3)} />
          <Row k="X_L" v={`${(aux.xOhmPerM * 1e6).toFixed(2)} µΩ/m`} />
          <Row k="Loss per conductor" v={`${aux.lossWPerM.toFixed(1)} W/m`} />
          <Row k={`Total loss (${aux.conductors} conductors)`} v={`${aux.lossTotalW.toFixed(0)} W over ${input.runLength.toFixed(2)} m (${mToFt(input.runLength).toFixed(1)} ft)`} />
          <Row k="Voltage drop" v={`${aux.voltageDropV.toFixed(2)} V (${aux.voltageDropPct.toFixed(3)} %)`} bad={aux.voltageDropPct > 1} />
        </div>
      </CardContent>
    </Card>
  )
}
