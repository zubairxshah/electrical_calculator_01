'use client'

import { useMemo, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'
import type { AmpacityResult, BusbarInput } from '@/types/busbar'
import { BusbarRangeError } from '@/lib/calculations/busbar/ampacity'
import {
  AMBIENT_PRESETS, MAX_BAR_TEMP_OPTIONS, optionsByBarCount, ratingChart, ratingOf, simpleInput, validateSimple,
} from '@/lib/calculations/busbar/simple'
import { recommend, sizesFor } from '@/lib/calculations/busbar/sizing'
import { cToF } from '@/lib/calculations/busbar/units'
import { Choice, UnitField } from './fields'
import { TIPS } from './tooltips'

type Task = 'size' | 'check'

interface Props {
  input: BusbarInput
  onChange: <K extends keyof BusbarInput>(key: K, value: BusbarInput[K]) => void
}

const INSTALL_LABEL: Record<BusbarInput['enclosure'], string> = {
  open: 'in open air',
  ventilated: 'inside a ventilated panel',
  sealed: 'inside a sealed panel',
}

function sizeText(r: AmpacityResult, material: string): string {
  const s = r.arrangement.size
  const one = s.system === 'imperial' ? s.labelImperial : s.label
  return `${r.arrangement.n > 1 ? `${r.arrangement.n} × ` : ''}${one} ${material === 'Cu' ? 'copper' : 'aluminium'}`
}

/** Guarded calculation: k2 can be out of range at extreme temperatures. */
function attempt<T>(fn: () => T): { value: T | null; error: string | null } {
  try {
    return { value: fn(), error: null }
  } catch (e) {
    if (e instanceof BusbarRangeError) return { value: null, error: e.message }
    throw e
  }
}

/** Plain-language busbar sizing: 5 inputs, one answer, and a rating chart for the chosen conditions. */
export default function BusbarSimple({ input, onChange }: Props) {
  const us = input.standard === 'US'
  const [task, setTask] = useState<Task>('size')
  const [showThin, setShowThin] = useState(false)
  const sizes = sizesFor({ standard: input.standard, minThicknessMm: 3 })
  const [checkSize, setCheckSize] = useState<string>(us ? 'i-1x0.25' : 'm-20x5')
  const [checkN, setCheckN] = useState<1 | 2 | 3 | 4>(1)
  const sizeId = sizes.some((s) => s.id === checkSize) ? checkSize : sizes[0].id

  const si = useMemo(() => simpleInput(input), [input])
  const validation = useMemo(() => validateSimple(input), [input])
  const ok = validation.success

  const best = useMemo(() => (ok && task === 'size' ? attempt(() => recommend(si)) : null), [ok, task, si])
  const options = useMemo(() => (ok && task === 'size' ? attempt(() => optionsByBarCount(si)) : null), [ok, task, si])
  const checked = useMemo(() => (ok && task === 'check' ? attempt(() => ratingOf(si, sizeId, checkN)) : null), [ok, task, si, sizeId, checkN])
  const chart = useMemo(() => (ok ? attempt(() => ratingChart(si, showThin ? 2 : 5)) : null), [ok, si, showThin])

  const rangeError = best?.error ?? checked?.error ?? chart?.error ?? null
  const mat = input.material === 'Cu' ? 'copper' : 'aluminium'
  const deg = (c: number) => (us ? `${cToF(c).toFixed(0)} °F (${c} °C)` : `${c} °C`)
  const conditions = `${INSTALL_LABEL[input.enclosure]}, ${deg(input.ambient)} room, bars up to ${deg(input.maxBarTemp)}, ${input.finish === 'painted' ? 'painted / sleeved' : 'bare'}, edge-mounted`
  // Keep a non-preset ambient (e.g. typed in Advanced) selectable rather than silently changing it
  const ambientOptions = [...new Set<number>([...AMBIENT_PRESETS, input.ambient].filter(Number.isFinite))]
    .sort((a, b) => a - b)
    .map((c) => ({ value: c, label: `${deg(c)}${c === 35 ? ' (typical indoor)' : c === 45 ? ' (hot plant room)' : c === 50 ? ' (outdoor kiosk, hot climate)' : ''}` }))

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">What do you need?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div role="radiogroup" aria-label="Task" className="grid grid-cols-2 rounded-md border p-1 gap-1">
            {([['size', 'Find bar size for a current'], ['check', 'Check what a bar can carry']] as const).map(([id, label]) => (
              <button
                key={id} type="button" role="radio" aria-checked={task === id} onClick={() => setTask(id)}
                className={`rounded px-3 py-2 text-sm transition-colors ${task === id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {task === 'size' ? (
              <UnitField id="bs-ib" label="Load current" unit="A" value={input.designCurrent}
                onChange={(v) => onChange('designCurrent', v ?? Number.NaN)} error={validation.errors.designCurrent} />
            ) : (
              <>
                <Choice
                  id="bs-size" label="Bar size (width × thickness)" value={sizeId}
                  options={sizes.map((s) => ({ value: s.id, label: s.system === 'imperial' ? `${s.labelImperial}  (${s.label.replace(/\.\d+/g, '')})` : s.label }))}
                  onChange={setCheckSize}
                />
                <Choice
                  id="bs-n" label="Bars per phase" value={checkN}
                  options={[1, 2, 3, 4].map((n) => ({ value: n as 1 | 2 | 3 | 4, label: String(n) }))}
                  onChange={setCheckN}
                />
              </>
            )}
            <Choice
              id="bs-material" label="Material" value={input.material}
              options={[{ value: 'Cu', label: 'Copper' }, { value: 'Al', label: 'Aluminium' }]}
              onChange={(v) => onChange('material', v)}
            />
            <Choice
              id="bs-install" label="Where are the bars?" value={input.enclosure} tip={TIPS.enclosure}
              options={[
                { value: 'ventilated', label: 'Inside a panel with vents (most common)' },
                { value: 'sealed', label: 'Inside a sealed panel (IP54 or higher)' },
                { value: 'open', label: 'Open air / bus room' },
              ]}
              onChange={(v) => onChange('enclosure', v)}
            />
            <Choice
              id="bs-ambient" label="Room (ambient) temperature" value={input.ambient} tip={TIPS.k2}
              options={ambientOptions} error={validation.errors.ambient}
              onChange={(v) => onChange('ambient', v)}
            />
            <Choice
              id="bs-maxbar" label="Maximum bar temperature" value={input.maxBarTemp} tip={TIPS.maxBarTemp}
              options={MAX_BAR_TEMP_OPTIONS.map((o) => ({ value: o.value, label: us ? o.label.replace(/^(\d+) °C/, (_, c) => `${cToF(+c).toFixed(0)} °F (${c} °C)`) : o.label }))}
              error={validation.errors.maxBarTemp}
              onChange={(v) => onChange('maxBarTemp', v)}
            />
            <Choice
              id="bs-finish" label="Bar surface" value={input.finish} tip={TIPS.emissivity}
              options={[{ value: 'bare', label: 'Bare' }, { value: 'painted', label: 'Painted, powder-coated or heat-shrink sleeved' }]}
              onChange={(v) => onChange('finish', v)}
            />
          </div>

          <p className="text-xs text-muted-foreground flex gap-1.5">
            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            Based on DIN 43671 / 43670 continuous ratings, corrected for room temperature and the panel. Short-circuit
            withstand, voltage drop and clearances are not checked here — switch to <strong>Advanced</strong> for those.
          </p>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {!ok ? (
          <div role="alert" className="rounded-md border p-4 text-sm bg-destructive/10 border-destructive/50">
            <p className="font-semibold flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Check the inputs</p>
            <ul className="list-disc pl-5">{Object.values(validation.errors).map((m) => <li key={m}>{m}</li>)}</ul>
          </div>
        ) : rangeError ? (
          <div role="alert" className="rounded-md border p-4 text-sm bg-destructive/10 border-destructive/50">{rangeError}</div>
        ) : task === 'size' ? (
          <Card className="border-2 border-primary/30">
            <CardContent className="pt-6 space-y-4">
              {best?.value ? (
                <>
                  <div>
                    <p className="text-sm text-muted-foreground">Use</p>
                    <p className="text-3xl font-bold">{sizeText(best.value, input.material)}</p>
                    <p className="text-sm mt-1">
                      Carries <strong>{best.value.deratedRating.toFixed(0)} A</strong> {conditions} — your load of{' '}
                      {input.designCurrent} A is {(best.value.utilisation * 100).toFixed(0)} % of that.
                    </p>
                  </div>
                  <LoadBar u={best.value.utilisation} />
                  <div>
                    <p className="text-sm font-medium mb-2">Other ways to carry {input.designCurrent} A</p>
                    <ul className="text-sm space-y-1">
                      {options?.value?.map(({ n, result }) => (
                        <li key={n} className="flex justify-between gap-3 border-b last:border-0 py-1">
                          <span className="text-muted-foreground">{n} bar{n > 1 ? 's' : ''} per phase</span>
                          <span>{result ? <>{sizeText(result, input.material)} · <strong>{result.deratedRating.toFixed(0)} A</strong></> : 'none in range'}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </>
              ) : (
                <p className="text-destructive font-semibold">
                  No standard bar arrangement carries {input.designCurrent} A under these conditions — consider a busway (bus duct) or splitting the load.
                </p>
              )}
            </CardContent>
          </Card>
        ) : checked?.value ? (
          <Card className="border-2 border-primary/30">
            <CardContent className="pt-6 space-y-2">
              <p className="text-sm text-muted-foreground">{sizeText(checked.value, input.material)} can carry</p>
              <p className="text-3xl font-bold">{checked.value.deratedRating.toFixed(0)} A</p>
              <p className="text-sm">{conditions}.</p>
              <p className="text-xs text-muted-foreground">
                Open-air table value {checked.value.baseRating.toFixed(0)} A per bar (DIN 43671, 35 °C air / 65 °C bar) × correction factors{' '}
                {checked.value.factors.filter((f) => Math.abs(f.value - 1) > 1e-6).map((f) => `${f.label.split(' ')[0]} ${f.value.toFixed(2)}`).join(', ') || 'none'}.
              </p>
            </CardContent>
          </Card>
        ) : null}

        {ok && chart?.value && (
          <Card>
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-base">Rating chart — {mat}, {INSTALL_LABEL[input.enclosure]}</CardTitle>
              <div className="flex items-center gap-2">
                <Switch id="bs-thin" checked={showThin} onCheckedChange={setShowThin} />
                <Label htmlFor="bs-thin" className="text-xs">Show thin strips (2–3 mm)</Label>
              </div>
            </CardHeader>
            <CardContent>
              <div className="max-h-[420px] overflow-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-background">
                    <tr className="text-left text-muted-foreground border-b">
                      <th className="py-1.5 pr-2 font-medium">Size</th>
                      <th className="py-1.5 pr-2 font-medium text-right">1 bar / phase</th>
                      <th className="py-1.5 font-medium text-right">2 bars / phase</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chart.value.map((row) => {
                      const fits = task === 'size' && row.one >= input.designCurrent
                      const isBest = task === 'size' && best?.value?.arrangement.size.id === row.size.id && best.value.arrangement.n === 1
                      return (
                        <tr key={row.size.id} className={`border-b last:border-0 ${isBest ? 'bg-primary/10 font-semibold' : ''}`}>
                          <td className="py-1 pr-2">
                            {row.size.system === 'imperial' ? row.size.labelImperial : row.size.label}
                            {isBest && <CheckCircle2 className="inline h-3.5 w-3.5 ml-1 text-green-600" aria-label="recommended" />}
                          </td>
                          <td className={`py-1 pr-2 text-right ${fits ? 'text-green-700 dark:text-green-400' : ''}`}>{row.one.toFixed(0)} A</td>
                          <td className="py-1 text-right text-muted-foreground">{row.two.toFixed(0)} A</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Ratings for a {deg(input.ambient)} room with bars up to {deg(input.maxBarTemp)} (+{si.tempRise} K rise, DIN 43671 k2). Panel factors are
                conservative engineering values — a type-tested panel may be rated higher.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

function LoadBar({ u }: { u: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-muted-foreground mb-1"><span>Loading</span><span>{(u * 100).toFixed(0)} %</span></div>
      <div className="h-2 rounded bg-muted overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(u * 100)} aria-label="Loading">
        <div className={`h-full ${u > 1 ? 'bg-red-500' : u > 0.9 ? 'bg-yellow-500' : 'bg-green-500'}`} style={{ width: `${Math.min(100, u * 100)}%` }} />
      </div>
    </div>
  )
}
