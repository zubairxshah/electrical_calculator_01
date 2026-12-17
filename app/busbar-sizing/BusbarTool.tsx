'use client'

import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { AlertCircle, Download, History, RotateCcw } from 'lucide-react'
import type { BusbarInput, BusbarStandard } from '@/types/busbar'
import { useBusbarStore } from '@/stores/useBusbarStore'
import { validateBusbarInput } from '@/lib/validation/busbarValidation'
import { calculateBusbar, compareMaterials } from '@/lib/calculations/busbar/calculate'
import { downloadBusbarPDF } from '@/lib/pdfGenerator.busbar'
import BusbarInputForm from '@/components/busbar/BusbarInputForm'
import BusbarResultCard from '@/components/busbar/BusbarResultCard'
import FactorTable from '@/components/busbar/FactorTable'
import ShortCircuitCard from '@/components/busbar/ShortCircuitCard'
import AuxiliaryCard from '@/components/busbar/AuxiliaryCard'
import BusbarCrossSection from '@/components/busbar/BusbarCrossSection'
import MaterialComparison from '@/components/busbar/MaterialComparison'
import BusbarHistorySidebar from '@/components/busbar/BusbarHistorySidebar'
import BusbarReferenceDialog from '@/components/busbar/BusbarReferenceDialog'
import BusbarErrorBoundary from '@/components/busbar/BusbarErrorBoundary'
import InfoTip from '@/components/busbar/InfoTip'
import { TIPS } from '@/components/busbar/tooltips'

const STANDARDS: { id: BusbarStandard; label: string }[] = [
  { id: 'IEC', label: 'International (IEC)' },
  { id: 'US', label: 'US (NEC / UL)' },
]

export default function BusbarTool() {
  return (
    <BusbarErrorBoundary onReset={() => useBusbarStore.getState().reset()}>
      <BusbarCalculator />
    </BusbarErrorBoundary>
  )
}

function BusbarCalculator() {
  const input = useBusbarStore((s) => s.input)
  const override = useBusbarStore((s) => s.override)
  const [showHistory, setShowHistory] = useState(false)
  const [showCompare, setShowCompare] = useState(false)
  const [exportError, setExportError] = useState<string | null>(null)

  const validation = useMemo(() => validateBusbarInput(input), [input])
  const result = useMemo(() => (validation.success ? calculateBusbar(input, override) : null), [input, override, validation.success])
  const comparison = useMemo(
    () => (validation.success && showCompare ? compareMaterials(input) : null),
    [input, validation.success, showCompare],
  )

  const onChange = <K extends keyof BusbarInput>(key: K, value: BusbarInput[K]) =>
    useBusbarStore.getState().setField(key, value)

  const handleExport = () => {
    if (!result) return
    try {
      setExportError(null)
      downloadBusbarPDF(result)
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'PDF export failed')
    }
  }

  const errorList = Object.entries(validation.errors)

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Busbar Sizing Calculator</h1>
          <p className="text-muted-foreground text-sm">
            {input.standard === 'IEC'
              ? 'DIN 43671 ratings · IEC 61439-1 temperature rise · IEC 60865-1 short-circuit withstand'
              : 'UL 891 / UL 67 temperature rise · NEC 366 & 408 · IEEE C37.20.1 · IEC 60865-1 forces'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="radiogroup" aria-label="Design standard" className="inline-flex items-center rounded-md border p-1 gap-1">
            {STANDARDS.map((s) => (
              <button
                key={s.id}
                type="button"
                role="radio"
                aria-checked={input.standard === s.id}
                onClick={() => useBusbarStore.getState().setStandard(s.id)}
                className={`rounded px-3 py-1 text-sm transition-colors ${input.standard === s.id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
              >
                {s.label}
              </button>
            ))}
            <span className="px-1"><InfoTip text={TIPS.standard} /></span>
          </div>
          <BusbarReferenceDialog />
          <Button variant="outline" size="sm" onClick={() => setShowHistory(true)}>
            <History className="h-4 w-4 mr-2" /> History
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport} disabled={!result}
            title={result ? undefined : 'Fix the input errors before exporting'}>
            <Download className="h-4 w-4 mr-2" /> Download PDF Calculation Sheet
          </Button>
          <Button variant="ghost" size="sm" onClick={() => useBusbarStore.getState().reset()}>
            <RotateCcw className="h-4 w-4 mr-2" /> Reset
          </Button>
        </div>
      </div>

      {exportError && (
        <div className="flex gap-2 rounded-md border p-3 text-sm bg-destructive/10 border-destructive/50">
          <AlertCircle className="h-4 w-4 mt-0.5 text-destructive" /> {exportError}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <BusbarInputForm input={input} errors={validation.errors} onChange={onChange} />

        <div className="space-y-4">
          {!validation.success ? (
            <div role="alert" className="rounded-md border p-4 text-sm bg-destructive/10 border-destructive/50 space-y-1">
              <p className="font-semibold flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Check the inputs</p>
              <ul className="list-disc pl-5">
                {errorList.map(([k, m]) => <li key={k}>{m}</li>)}
              </ul>
            </div>
          ) : result ? (
            <>
              <BusbarResultCard result={result} override={override} onOverride={(o) => useBusbarStore.getState().setOverride(o)} />
              {result.recommended && <BusbarCrossSection result={result} />}
              {result.recommended && <FactorTable rating={result.recommended} designCurrent={input.designCurrent} />}
              {result.recommended && (
                <ShortCircuitCard sc={result.shortCircuit} rating={result.recommended} supportSpan={input.supportSpan} />
              )}
              {result.recommended && result.auxiliary && result.clearance && (
                <AuxiliaryCard aux={result.auxiliary} clearance={result.clearance} input={input} />
              )}
              <div>
                <Button variant="outline" size="sm" onClick={() => setShowCompare((v) => !v)} aria-expanded={showCompare}>
                  {showCompare ? 'Hide' : 'Show'} copper vs aluminium comparison
                </Button>
              </div>
              {comparison && <MaterialComparison comparison={comparison} />}
            </>
          ) : null}
        </div>
      </div>

      <BusbarHistorySidebar isOpen={showHistory} onClose={() => setShowHistory(false)} result={result} />
    </div>
  )
}
