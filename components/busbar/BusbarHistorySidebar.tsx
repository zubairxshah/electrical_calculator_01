'use client'

import { useEffect, useState } from 'react'
import { useBusbarStore } from '@/stores/useBusbarStore'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Save, Trash2, Upload, X } from 'lucide-react'
import type { BusbarResult } from '@/types/busbar'

interface Props {
  isOpen: boolean
  onClose: () => void
  result: BusbarResult | null
}

/** Last 20 calculations stored on this device (FR-020) */
export default function BusbarHistorySidebar({ isOpen, onClose, result }: Props) {
  const history = useBusbarStore((s) => s.history)
  const [name, setName] = useState('')

  useEffect(() => {
    if (isOpen) useBusbarStore.getState().refreshHistory()
  }, [isOpen])

  if (!isOpen) return null

  const restore = (id: string) => {
    const entry = useBusbarStore.getState().history.find((e) => e.id === id)
    if (!entry) return
    useBusbarStore.getState().loadInput(entry.input, entry.override)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Busbar calculation history">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-md bg-background shadow-xl flex flex-col h-full">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold">Saved calculations</h3>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close history"><X className="h-4 w-4" /></Button>
        </div>
        <form
          className="flex gap-2 p-4 border-b"
          onSubmit={(e) => {
            e.preventDefault()
            if (result) {
              useBusbarStore.getState().saveToHistory(name, result)
              setName('')
            }
          }}
        >
          <Input aria-label="Name for this calculation" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. MDB-1 main bus" />
          <Button type="submit" disabled={!result}><Save className="h-4 w-4 mr-2" />Save</Button>
        </form>
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No saved calculations yet.</p>
          ) : (
            history.map((e) => (
              <Card key={e.id}>
                <CardContent className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{e.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {e.input.standard} · {e.input.designCurrent} A · {e.summary.label}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {e.summary.status === 'pass' ? '✓' : '✗'} {e.summary.deratedRating.toFixed(0)} A · {new Date(e.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="outline" size="sm" onClick={() => restore(e.id)} aria-label={`Restore ${e.name}`}><Upload className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" onClick={() => useBusbarStore.getState().deleteFromHistory(e.id)} aria-label={`Delete ${e.name}`}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
        {history.length > 0 && (
          <div className="p-4 border-t">
            <Button variant="outline" className="w-full" onClick={() => { if (window.confirm('Delete all saved busbar calculations?')) useBusbarStore.getState().clearHistory() }}>
              Clear all
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
