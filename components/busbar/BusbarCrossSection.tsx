'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { BusbarResult } from '@/types/busbar'
import { mmToIn } from '@/lib/calculations/busbar/units'

const COLORS: Record<string, string> = {
  L1: '#b45309', // brown
  L2: '#1f2937', // black
  L3: '#6b7280', // grey
  N: '#2563eb', // blue
  PE: '#16a34a', // green (yellow-green PE)
}

interface Group {
  label: string
  widthMm: number
  thicknessMm: number
  n: number
}

const dual = (mm: number) => `${mm.toFixed(mm < 20 ? 1 : 0)} mm / ${mmToIn(mm).toFixed(2)}"`

/** Scaled cross-section of the phase, neutral and PE packs with dimensions and clearances (FR-027). */
export default function BusbarCrossSection({ result }: { result: BusbarResult }) {
  const r = result.recommended
  if (!r) return null
  const { input, auxiliary, clearance } = result
  const { size, n } = r.arrangement
  const phases = input.phaseConfig === '1P' ? ['L1', 'L2'] : ['L1', 'L2', 'L3']
  if (input.currentType === 'DC') phases.splice(0, 2, 'L+', 'L−')
  const groups: Group[] = phases.map((p) => ({ label: p, widthMm: size.widthMm, thicknessMm: size.thicknessMm, n }))
  const nr = auxiliary?.neutral?.rating
  if (nr) groups.push({ label: 'N', widthMm: nr.arrangement.size.widthMm, thicknessMm: nr.arrangement.size.thicknessMm, n: nr.arrangement.n })
  const pe = auxiliary?.pe.size
  if (pe) groups.push({ label: 'PE', widthMm: pe.widthMm, thicknessMm: pe.thicknessMm, n: 1 })

  const flat = input.orientation === 'flatwise'
  const a = input.phaseSpacing
  // Layout in mm: groups along the main axis at pitch a; bar packs centred on each pitch point
  const packDepth = (g: Group) => g.n * g.thicknessMm + (g.n - 1) * g.thicknessMm
  const maxW = Math.max(...groups.map((g) => g.widthMm))
  const margin = 30
  const mainLen = (groups.length - 1) * a + Math.max(...groups.map(packDepth)) + 2 * margin
  const crossLen = maxW + 2 * margin + 30
  const vbW = flat ? crossLen : mainLen
  const vbH = flat ? mainLen : crossLen

  const rects: { x: number; y: number; w: number; h: number; color: string }[] = []
  const labels: { x: number; y: number; text: string; color: string }[] = []
  groups.forEach((g, gi) => {
    const centre = margin + Math.max(...groups.map(packDepth)) / 2 + gi * a
    const depth = packDepth(g)
    const color = COLORS[g.label] ?? (g.label === 'L+' ? '#dc2626' : '#1f2937')
    for (let b = 0; b < g.n; b++) {
      const off = centre - depth / 2 + b * 2 * g.thicknessMm
      if (flat) rects.push({ x: margin, y: off, w: g.widthMm, h: g.thicknessMm, color })
      else rects.push({ x: off, y: margin + 20, w: g.thicknessMm, h: g.widthMm, color })
    }
    if (flat) labels.push({ x: margin + g.widthMm + 6, y: centre + 3, text: g.label, color })
    else labels.push({ x: centre, y: margin + 12, text: g.label, color })
  })

  // Dimension: phase pitch between first two groups
  const c0 = margin + Math.max(...groups.map(packDepth)) / 2
  const c1 = c0 + a
  const dimPos = flat ? margin + maxW + 22 : margin + 20 + maxW + 14
  const fs = Math.max(6, Math.min(vbW, vbH) / 40)

  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Cross-section</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full max-h-80 bg-muted/30 rounded"
          role="img"
          aria-label={`Cross-section: ${groups.map((g) => `${g.label} ${g.n} × ${g.widthMm.toFixed(1)} × ${g.thicknessMm.toFixed(1)} mm`).join(', ')}; phase spacing ${a} mm`}
        >
          {rects.map((rc, i) => (
            <rect key={i} x={rc.x} y={rc.y} width={rc.w} height={rc.h} fill={rc.color} fillOpacity={0.85} stroke={rc.color} strokeWidth={0.5} />
          ))}
          {labels.map((l) => (
            <text key={l.text} x={l.x} y={l.y} fontSize={fs * 1.3} fontWeight={700} fill={l.color} textAnchor={flat ? 'start' : 'middle'}>{l.text}</text>
          ))}
          {groups.length > 1 && (
            flat ? (
              <g stroke="currentColor" strokeWidth={0.6} className="text-foreground">
                <line x1={dimPos} y1={c0} x2={dimPos} y2={c1} markerStart="url(#bb-arrow)" markerEnd="url(#bb-arrow)" />
                <text x={dimPos + 4} y={(c0 + c1) / 2} fontSize={fs} stroke="none" fill="currentColor">a = {dual(a)}</text>
              </g>
            ) : (
              <g stroke="currentColor" strokeWidth={0.6} className="text-foreground">
                <line x1={c0} y1={dimPos} x2={c1} y2={dimPos} markerStart="url(#bb-arrow)" markerEnd="url(#bb-arrow)" />
                <text x={(c0 + c1) / 2} y={dimPos + fs * 1.4} fontSize={fs} textAnchor="middle" stroke="none" fill="currentColor">a = {dual(a)}</text>
              </g>
            )
          )}
          <defs>
            <marker id="bb-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor" />
            </marker>
          </defs>
        </svg>
        <ul className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
          <li>Phase bar: {n} × {dual(size.widthMm)} × {dual(size.thicknessMm)}</li>
          <li>Gap between parallel bars: {dual(size.thicknessMm)} (= t)</li>
          <li>Phase centre spacing a: {dual(a)}</li>
          {clearance && (
            <li className={clearance.pass ? '' : 'text-destructive font-medium'}>
              Clear gap {dual(clearance.actualGapMm)} vs min. {dual(clearance.phaseToPhaseMm)} ({clearance.basis})
            </li>
          )}
          {clearance && <li>Min. phase-to-earth clearance: {dual(clearance.phaseToEarthMm)}</li>}
          {clearance?.overSurfaceMm != null && <li>Min. over-surface (creepage): {dual(clearance.overSurfaceMm)}</li>}
        </ul>
      </CardContent>
    </Card>
  )
}
