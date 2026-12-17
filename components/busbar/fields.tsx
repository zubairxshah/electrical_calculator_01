'use client'

import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import NumberField from '@/components/panel-schedule/NumberField'
import InfoTip from './InfoTip'

interface UnitFieldProps {
  id: string
  label: string
  unit: string
  /** SI value from the store */
  value: number | null
  /** SI → display */
  toDisplay?: (si: number) => number
  /** display → SI */
  fromDisplay?: (d: number) => number
  onChange: (si: number | null) => void
  error?: string
  hint?: string
  nullable?: boolean
  tip?: string
}

/** Numeric field that shows a converted value (metric or imperial) but stores SI (FR-028). */
export function UnitField({ id, label, unit, value, toDisplay, fromDisplay, onChange, error, hint, nullable, tip }: UnitFieldProps) {
  const shown = value === null || !Number.isFinite(value) ? value : toDisplay ? Number(toDisplay(value).toFixed(4)) : value
  return (
    <div className="relative">
      {tip && (
        <span className="absolute right-0 top-0.5">
          <InfoTip text={tip} />
        </span>
      )}
      <NumberField
        id={id}
        label={label}
        unit={unit}
        value={shown}
        nullable={nullable}
        error={error}
        hint={hint}
        onChange={(d) => onChange(d === null ? null : Number.isFinite(d) && fromDisplay ? fromDisplay(d) : d)}
      />
    </div>
  )
}

interface ChoiceProps<T extends string | number> {
  id: string
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  tip?: string
  error?: string
}

export function Choice<T extends string | number>({ id, label, value, options, onChange, tip, error }: ChoiceProps<T>) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="flex items-center gap-1">
        {label} {tip && <InfoTip text={tip} />}
      </Label>
      <Select
        value={String(value)}
        onValueChange={(v) => {
          const opt = options.find((o) => String(o.value) === v)
          if (opt) onChange(opt.value)
        }}
      >
        <SelectTrigger id={id} aria-invalid={!!error}><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={String(o.value)} value={String(o.value)}>{o.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
