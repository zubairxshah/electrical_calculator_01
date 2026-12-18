import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  ArrangementOverride, BusbarActions, BusbarHistoryEntry, BusbarInput, BusbarResult, BusbarState, BusbarStandard,
} from '@/types/busbar'
import { defaultInput } from '@/lib/calculations/busbar/defaults'
import { arrangementLabel } from '@/lib/calculations/busbar/format'

const HISTORY_KEY = 'electromate-busbar-history'
export const MAX_BUSBAR_HISTORY = 20

function readHistory(): BusbarHistoryEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeHistory(entries: BusbarHistoryEntry[]) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, MAX_BUSBAR_HISTORY)))
  } catch {
    // History is a convenience — never block the calculator
  }
}

/** Fields that keep their value when the standard family changes (everything else resets to the family default) */
const SHARED_FIELDS: (keyof BusbarInput)[] = [
  'currentType', 'phaseConfig', 'designCurrent', 'material', 'alGrade', 'finish', 'barsPerPhase', 'minThicknessMm', 'orientation',
  'enclosure', 'factorOverrides', 'altitude', 'faultCurrent', 'faultDuration', 'peakMethod', 'xrRatio', 'peakFactor',
  'finalScTemp', 'phaseSpacing', 'supportSpan', 'beamType', 'plasticFactor', 'yieldStrength', 'neutralPct', 'runLength',
  'powerFactor', 'alDensityLimit', 'impulseVoltage',
]

export const useBusbarStore = create<BusbarState & BusbarActions>()(
  persist(
    (set, get) => ({
      mode: 'simple',
      input: defaultInput('IEC'),
      override: null,
      history: [],

      setMode: (mode) => set({ mode, override: null }),

      setField: (key, value) => set({ input: { ...get().input, [key]: value }, override: get().override }),

      setStandard: (standard: BusbarStandard) => {
        const current = get().input
        if (current.standard === standard) return
        const next = defaultInput(standard)
        // Engine values are SI, so geometry entered in one family converts exactly when shown in the other (FR-028)
        for (const k of SHARED_FIELDS) (next as unknown as Record<string, unknown>)[k] = current[k]
        set({ input: next, override: null })
      },

      setOverride: (override: ArrangementOverride | null) => set({ override }),

      reset: () => set({ input: defaultInput(get().input.standard), override: null }),

      loadInput: (input, override = null) => set({ input: { ...defaultInput(input.standard), ...input }, override }),

      refreshHistory: () => set({ history: readHistory() }),

      saveToHistory: (name: string, result: BusbarResult) => {
        const r = result.recommended
        const entry: BusbarHistoryEntry = {
          id: `bb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toISOString(),
          name: name.trim() || `${result.input.designCurrent} A ${result.input.material}`,
          input: get().input,
          override: get().override,
          summary: r
            ? {
                label: arrangementLabel(r, result.input.material).primary,
                deratedRating: r.deratedRating,
                utilisation: r.utilisation,
                status: r.pass && !result.alerts.some((a) => a.severity === 'error') ? 'pass' : 'fail',
              }
            : { label: 'No standard size', deratedRating: 0, utilisation: 0, status: 'fail' },
        }
        const entries = [entry, ...readHistory()].slice(0, MAX_BUSBAR_HISTORY)
        writeHistory(entries)
        set({ history: entries })
      },

      deleteFromHistory: (id: string) => {
        const entries = readHistory().filter((e) => e.id !== id)
        writeHistory(entries)
        set({ history: entries })
      },

      clearHistory: () => {
        writeHistory([])
        set({ history: [] })
      },
    }),
    {
      name: 'electromate-busbar',
      // v2 (2026-12-19): short-circuit check became opt-in and minThicknessMm was added — older saved
      // inputs carried a 50 kA / 1 s fault that silently upsized every result, so they are reset.
      version: 2,
      migrate: () => ({}),
      partialize: (s) => ({ mode: s.mode, input: s.input, override: s.override }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<BusbarState>
        return {
          ...current,
          mode: p.mode ?? current.mode,
          input: p.input ? { ...defaultInput(p.input.standard ?? 'IEC'), ...p.input } : current.input,
          override: p.override ?? null,
        }
      },
    },
  ),
)
