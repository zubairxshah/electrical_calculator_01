'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import type { BusbarInput } from '@/types/busbar'
import { TEMP_RISE_OPTIONS } from '@/lib/standards/busbarData'
import { cToF, fToC, ftToM, inToMm, mmToIn, mToFt } from '@/lib/calculations/busbar/units'
import { Choice, UnitField } from './fields'
import InfoTip from './InfoTip'
import { TIPS } from './tooltips'

interface Props {
  input: BusbarInput
  errors: Record<string, string | undefined>
  onChange: <K extends keyof BusbarInput>(key: K, value: BusbarInput[K]) => void
}

/** All busbar inputs; units follow the standard family (IEC metric, US imperial) — FR-028 */
export default function BusbarInputForm({ input, errors, onChange }: Props) {
  const us = input.standard === 'US'
  const len = us ? { unit: 'in', to: mmToIn, from: inToMm } : { unit: 'mm', to: undefined, from: undefined }
  const temp = us ? { unit: '°F', to: cToF, from: fToC } : { unit: '°C', to: undefined, from: undefined }
  const dist = us ? { unit: 'ft', to: mToFt, from: ftToM } : { unit: 'm', to: undefined, from: undefined }
  const num = (v: number | null) => (v === null ? Number.NaN : v)

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">System &amp; load</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Choice
            id="bb-current-type" label="Current type" value={input.currentType} tip={TIPS.skin}
            options={[{ value: 'AC', label: 'AC' }, { value: 'DC', label: 'DC' }]}
            onChange={(v) => {
              onChange('currentType', v)
              if (v === 'DC') onChange('phaseConfig', '1P')
            }}
          />
          <Choice
            id="bb-phase" label="Phase configuration" value={input.phaseConfig} error={errors.phaseConfig}
            options={
              input.currentType === 'DC'
                ? [{ value: '1P', label: 'DC (2-conductor)' }]
                : [{ value: '3P', label: '3-phase (3P)' }, { value: '3P+N', label: '3-phase + neutral (3P+N)' }, { value: '1P', label: 'Single-phase' }]
            }
            onChange={(v) => onChange('phaseConfig', v)}
          />
          {input.currentType === 'AC' && (
            <Choice
              id="bb-freq" label="Frequency" value={input.frequency}
              options={[{ value: 50, label: '50 Hz' }, { value: 60, label: '60 Hz' }]}
              onChange={(v) => onChange('frequency', v)}
            />
          )}
          <UnitField id="bb-ib" label="Design current Ib" unit="A" value={input.designCurrent}
            onChange={(v) => onChange('designCurrent', num(v))} error={errors.designCurrent} />
          <UnitField id="bb-v" label="System voltage" unit="V" value={input.systemVoltage}
            onChange={(v) => onChange('systemVoltage', num(v))} error={errors.systemVoltage} />
          <UnitField id="bb-pf" label="Power factor" unit="cos φ" value={input.powerFactor}
            onChange={(v) => onChange('powerFactor', num(v))} error={errors.powerFactor} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Material &amp; configuration</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Choice
            id="bb-material" label="Conductor material" value={input.material}
            options={[{ value: 'Cu', label: 'Copper ETP (C11000, ~100 % IACS)' }, { value: 'Al', label: 'Aluminium' }]}
            onChange={(v) => onChange('material', v)}
          />
          {input.material === 'Al' && (
            <Choice
              id="bb-grade" label="Aluminium grade" value={input.alGrade}
              options={[{ value: '6101', label: '6101-T61 (~57 % IACS)' }, { value: '1350', label: '1350 / E-Al (~61 % IACS)' }]}
              onChange={(v) => onChange('alGrade', v)}
            />
          )}
          <Choice
            id="bb-finish" label="Surface finish" value={input.finish} tip={TIPS.emissivity}
            options={[{ value: 'bare', label: 'Bare / unpainted' }, { value: 'painted', label: 'Painted / matte black / powder coated' }]}
            onChange={(v) => onChange('finish', v)}
          />
          <Choice
            id="bb-bars" label="Bars per phase" value={input.barsPerPhase} tip={TIPS.proximity}
            options={[{ value: 'auto', label: 'Auto (1–4)' }, { value: 1, label: '1' }, { value: 2, label: '2' }, { value: 3, label: '3' }, { value: 4, label: '4' }]}
            onChange={(v) => onChange('barsPerPhase', v)}
          />
          <Choice
            id="bb-min-t" label="Thinnest bar allowed" value={input.minThicknessMm}
            options={[
              { value: 5, label: us ? '1/4" and thicker (recommended)' : '5 mm and thicker (recommended)' },
              { value: 10, label: us ? '3/8" and thicker' : '10 mm only' },
              { value: 3, label: us ? '1/8" and thicker' : '3 mm and thicker' },
              { value: 2, label: 'Any (incl. 2 mm strips)' },
            ]}
            onChange={(v) => onChange('minThicknessMm', v)}
          />
          <Choice
            id="bb-orient" label="Mounting orientation" value={input.orientation} tip={TIPS.orientation}
            options={[{ value: 'edgewise', label: 'Edge-mounted (width vertical)' }, { value: 'flatwise', label: 'Flat-mounted (width horizontal)' }]}
            onChange={(v) => onChange('orientation', v)}
          />
          <Choice
            id="bb-enclosure" label="Enclosure" value={input.enclosure} tip={TIPS.enclosure}
            options={[{ value: 'open', label: 'Open air / free-standing' }, { value: 'ventilated', label: 'Ventilated enclosure' }, { value: 'sealed', label: 'Non-ventilated / IP54+' }]}
            onChange={(v) => onChange('enclosure', v)}
          />
          <UnitField id="bb-ovr-enc" label="Enclosure factor override" unit="0.3–1, blank = default" nullable
            value={input.factorOverrides.enclosure ?? null} error={errors['factorOverrides.enclosure']}
            onChange={(v) => onChange('factorOverrides', { ...input.factorOverrides, enclosure: v })} />
          <UnitField id="bb-ovr-ori" label="Orientation factor override" unit="0.3–1, blank = default" nullable
            value={input.factorOverrides.orientation ?? null} error={errors['factorOverrides.orientation']}
            onChange={(v) => onChange('factorOverrides', { ...input.factorOverrides, orientation: v })} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Thermal &amp; environment</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <UnitField id="bb-ambient" label="Ambient temperature" unit={temp.unit} value={input.ambient}
            toDisplay={temp.to} fromDisplay={temp.from} tip={TIPS.k2}
            onChange={(v) => onChange('ambient', num(v))} error={errors.ambient} />
          <Choice
            id="bb-rise" label={us ? 'Permissible rise (UL 891 / IEEE)' : 'Permissible rise (IEC 61439-1)'} value={input.tempRise} tip={TIPS.deltaT}
            error={errors.tempRise}
            options={TEMP_RISE_OPTIONS[input.standard].map((o) => ({ value: o.value as number, label: o.label }))}
            onChange={(v) => onChange('tempRise', v)}
          />
          <UnitField id="bb-alt" label="Altitude" unit={us ? 'ft' : 'm'} value={input.altitude}
            toDisplay={us ? mToFt : undefined} fromDisplay={us ? ftToM : undefined}
            hint={us ? 'Derated above 3300 ft' : 'Derated above 2000 m'}
            onChange={(v) => onChange('altitude', num(v))} error={errors.altitude} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Short-circuit &amp; geometry</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <UnitField id="bb-isc" label="Short-circuit current Isc" unit="kA rms, blank = skip" nullable
            hint="Prospective fault level at this busbar — leave blank to size on load current only"
            value={input.faultCurrent} onChange={(v) => onChange('faultCurrent', v)} error={errors.faultCurrent} tip={TIPS.adiabatic} />
          <UnitField id="bb-t" label="Fault duration t" unit="s" value={input.faultDuration}
            hint="Panel rated Icw time (often 1 s), or the upstream breaker clearing time (MCCB ≈ 0.02–0.1 s)"
            onChange={(v) => onChange('faultDuration', num(v))} error={errors.faultDuration} />
          <Choice
            id="bb-peak" label="Peak factor method" value={input.peakMethod} tip={TIPS.peak}
            options={[{ value: 'table', label: 'IEC 61439-1 Table 7' }, { value: 'xr', label: 'From X/R (IEC 60909)' }, { value: 'factor', label: 'Enter n' }]}
            onChange={(v) => onChange('peakMethod', v)}
          />
          {input.peakMethod === 'xr' && (
            <UnitField id="bb-xr" label="X/R ratio" unit="—" value={input.xrRatio}
              onChange={(v) => onChange('xrRatio', num(v))} error={errors.xrRatio} />
          )}
          {input.peakMethod === 'factor' && (
            <UnitField id="bb-n" label="Peak factor n" unit="i_p / I_k" value={input.peakFactor}
              onChange={(v) => onChange('peakFactor', num(v))} error={errors.peakFactor} />
          )}
          <UnitField id="bb-a" label="Phase centre spacing a" unit={len.unit} value={input.phaseSpacing}
            toDisplay={len.to} fromDisplay={len.from} tip={TIPS.clearance}
            onChange={(v) => onChange('phaseSpacing', num(v))} error={errors.phaseSpacing} />
          <UnitField id="bb-span" label="Insulator support span" unit={len.unit} value={input.supportSpan}
            toDisplay={len.to} fromDisplay={len.from} tip={TIPS.span}
            onChange={(v) => onChange('supportSpan', num(v))} error={errors.supportSpan} />
          <Choice
            id="bb-beam" label="Support arrangement" value={input.beamType}
            options={[{ value: 'continuous', label: 'Continuous, ≥ 2 spans (β = 0.73)' }, { value: 'simple', label: 'Single span (β = 1.0)' }]}
            onChange={(v) => onChange('beamType', v)}
          />
          <Choice
            id="bb-q" label="Stress limit" value={input.plasticFactor} tip={TIPS.plastic}
            options={[{ value: 1, label: 'Elastic, q = 1 (conservative)' }, { value: 1.5, label: 'Plastic, q = 1.5 (IEC 60865-1)' }]}
            onChange={(v) => onChange('plasticFactor', v)}
          />
          <UnitField id="bb-rp" label="Yield strength Rp0.2" unit="N/mm², blank = default" nullable
            value={input.yieldStrength} onChange={(v) => onChange('yieldStrength', v)} error={errors.yieldStrength}
            hint={input.material === 'Cu' ? 'Default 250 N/mm² (Cu-ETP)' : input.alGrade === '6101' ? 'Default 103 N/mm² (6101-T61)' : 'Default 60 N/mm² (1350)'} />
          <Choice
            id="bb-thetaf" label="Max. short-circuit temperature" value={input.finalScTemp}
            options={[{ value: 200, label: '200 °C (IEC 60865-1, recommended)' }, { value: 250, label: '250 °C' }]}
            onChange={(v) => onChange('finalScTemp', v)}
          />
          {input.standard === 'IEC' && (
            <Choice
              id="bb-uimp" label="Rated impulse voltage Uimp" value={input.impulseVoltage} tip={TIPS.clearance}
              options={[2.5, 4, 6, 8, 12].map((v) => ({ value: v as BusbarInput['impulseVoltage'], label: `${v} kV` }))}
              onChange={(v) => onChange('impulseVoltage', v)}
            />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3"><CardTitle className="text-base">Neutral, voltage drop &amp; checks</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {input.phaseConfig === '3P+N' && (
            <Choice
              id="bb-neutral" label="Neutral size" value={input.neutralPct} tip={TIPS.neutral}
              options={[{ value: 50, label: '50 % of phase' }, { value: 100, label: '100 % of phase' }, { value: 200, label: '200 % (harmonics)' }]}
              onChange={(v) => onChange('neutralPct', v)}
            />
          )}
          <UnitField id="bb-run" label="Busbar run length" unit={dist.unit} value={input.runLength}
            toDisplay={dist.to} fromDisplay={dist.from}
            onChange={(v) => onChange('runLength', num(v))} error={errors.runLength} />
          <div className="space-y-2">
            <Label htmlFor="bb-density" className="flex items-center gap-1">
              US current-density check <InfoTip text={TIPS.density} />
            </Label>
            <div className="flex items-center gap-3">
              <Switch id="bb-density" checked={input.densityCheck} onCheckedChange={(c) => onChange('densityCheck', c)} />
              {input.material === 'Al' && input.densityCheck && (
                <Choice
                  id="bb-al-limit" label="Al limit" value={input.alDensityLimit}
                  options={[{ value: 700, label: '700 A/in²' }, { value: 750, label: '750 A/in²' }]}
                  onChange={(v) => onChange('alDensityLimit', v)}
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
