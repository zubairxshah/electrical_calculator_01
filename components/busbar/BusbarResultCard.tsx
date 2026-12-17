'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AlertCircle, AlertTriangle, Info, RotateCcw } from 'lucide-react'
import type { ArrangementOverride, BusbarResult } from '@/types/busbar'
import { arrangementLabel, areaLabel, massLabel } from '@/lib/calculations/busbar/format'
import { massPerMetre } from '@/lib/calculations/busbar/calculate'
import { catalogueFor } from '@/lib/calculations/busbar/sizing'
import { Choice } from './fields'

interface Props {
  result: BusbarResult
  override: ArrangementOverride | null
  onOverride: (o: ArrangementOverride | null) => void
}

const ALERT_STYLE = {
  error: { cls: 'bg-destructive/10 border-destructive/50', Icon: AlertCircle, iconCls: 'text-destructive' },
  warning: { cls: 'bg-yellow-50 border-yellow-200 dark:bg-yellow-950/30 dark:border-yellow-800', Icon: AlertTriangle, iconCls: 'text-yellow-600' },
  info: { cls: 'bg-blue-50 border-blue-200 dark:bg-blue-950/30 dark:border-blue-800', Icon: Info, iconCls: 'text-blue-600' },
} as const

function StatusBadge({ label, ok, na }: { label: string; ok: boolean; na?: boolean }) {
  return (
    <Badge variant="outline" className={na ? 'text-muted-foreground' : ok ? 'border-green-500 text-green-700 dark:text-green-400' : 'border-red-500 text-red-700 dark:text-red-400'}>
      {label}: {na ? 'not checked' : ok ? 'PASS' : 'FAIL'}
    </Badge>
  )
}

export function AlertList({ result }: { result: BusbarResult }) {
  if (result.alerts.length === 0) return null
  return (
    <div className="space-y-2" aria-live="polite">
      {result.alerts.map((a, i) => {
        const s = ALERT_STYLE[a.severity]
        return (
          <div key={`${a.code}-${i}`} className={`flex gap-2 rounded-md border p-3 text-sm ${s.cls}`}>
            <s.Icon className={`h-4 w-4 mt-0.5 shrink-0 ${s.iconCls}`} />
            <div>
              {a.message}
              {a.reference && <span className="text-xs text-muted-foreground"> ({a.reference})</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function BusbarResultCard({ result, override, onOverride }: Props) {
  const r = result.recommended
  const sizes = catalogueFor(result.input.standard)
  const sizeOptions = sizes.map((s) => ({ value: s.id, label: s.system === 'imperial' ? `${s.labelImperial}` : s.label }))

  return (
    <Card className="border-2 border-primary/30">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{result.isOverride ? 'Selected busbar (manual)' : 'Recommended busbar'}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {r ? (
          <>
            <div>
              <p className="text-2xl font-bold">{arrangementLabel(r, result.input.material).primary}</p>
              <p className="text-sm text-muted-foreground">{arrangementLabel(r, result.input.material).secondary}</p>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
              <div><dt className="text-muted-foreground">Derated ampacity</dt><dd className="font-semibold">{r.deratedRating.toFixed(0)} A</dd></div>
              <div><dt className="text-muted-foreground">Design current</dt><dd className="font-semibold">{result.input.designCurrent} A</dd></div>
              <div><dt className="text-muted-foreground">Cross-section</dt><dd className="font-semibold">{areaLabel(r.arrangement.totalAreaMm2)}</dd></div>
              <div><dt className="text-muted-foreground">Mass</dt><dd className="font-semibold">{massLabel(massPerMetre(r, result.input.material))}</dd></div>
            </dl>
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Utilisation</span><span>{(r.utilisation * 100).toFixed(1)} %</span>
              </div>
              <div className="h-2 rounded bg-muted overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(r.utilisation * 100)} aria-label="Utilisation">
                <div className={`h-full ${r.utilisation > 1 ? 'bg-red-500' : r.utilisation > 0.9 ? 'bg-yellow-500' : 'bg-green-500'}`} style={{ width: `${Math.min(100, r.utilisation * 100)}%` }} />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge label="Ampacity" ok={r.pass} />
              <StatusBadge label="SC thermal" ok={!!result.shortCircuit?.thermalPass} na={!result.shortCircuit?.checked} />
              <StatusBadge label="SC mechanical" ok={!!result.shortCircuit?.mechanicalPass} na={!result.shortCircuit?.checked} />
              <StatusBadge label="Clearance" ok={!!result.clearance?.pass} />
              {result.auxiliary && (
                <Badge variant="outline">
                  ΔT actual {result.auxiliary.deltaTBelowTable ? '≤ ' : ''}{result.auxiliary.deltaTActual.toFixed(1)} K / {result.input.tempRise} K
                </Badge>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-2">
            <p className="font-semibold text-destructive">No standard arrangement satisfies all criteria.</p>
            {result.alternatives.length > 0 && (
              <ul className="list-disc pl-5 text-sm space-y-1">
                {result.alternatives.map((a) => <li key={a}>{a}</li>)}
              </ul>
            )}
          </div>
        )}

        <AlertList result={result} />

        <div className="rounded-md border p-3 space-y-2">
          <p className="text-sm font-medium">Choose a different arrangement</p>
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] items-end">
            <Choice
              id="bb-override-size" label="Bar size" value={override?.sizeId ?? r?.arrangement.size.id ?? sizes[0].id}
              options={sizeOptions}
              onChange={(v) => onOverride({ sizeId: v, n: override?.n ?? r?.arrangement.n ?? 1 })}
            />
            <Choice
              id="bb-override-n" label="Bars / phase" value={override?.n ?? r?.arrangement.n ?? 1}
              options={[1, 2, 3, 4].map((n) => ({ value: n as 1 | 2 | 3 | 4, label: String(n) }))}
              onChange={(n) => onOverride({ sizeId: override?.sizeId ?? r?.arrangement.size.id ?? sizes[0].id, n })}
            />
            <Button variant="outline" size="sm" disabled={!override} onClick={() => onOverride(null)}>
              <RotateCcw className="h-4 w-4 mr-2" /> Reset to recommended
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
