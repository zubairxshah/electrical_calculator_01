'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { BusbarResult, MaterialComparison as Comparison } from '@/types/busbar'
import { arrangementLabel, areaLabel, massLabel } from '@/lib/calculations/busbar/format'
import { massPerMetre } from '@/lib/calculations/busbar/calculate'

function cells(r: BusbarResult, material: 'Cu' | 'Al') {
  const rec = r.recommended
  if (!rec) return { size: 'No standard size', area: '—', mass: '—', rating: '—', loss: '—', sc: '—' }
  const sc = r.shortCircuit
  return {
    size: arrangementLabel(rec, material).primary,
    area: areaLabel(rec.arrangement.totalAreaMm2),
    mass: massLabel(massPerMetre(rec, material)),
    rating: `${rec.deratedRating.toFixed(0)} A (${(rec.utilisation * 100).toFixed(0)} %)`,
    loss: r.auxiliary ? `${r.auxiliary.lossWPerM.toFixed(1)} W/m` : '—',
    sc: sc?.checked ? `σ ${sc.stress.toFixed(0)}/${sc.permissibleStress.toFixed(0)} N/mm², S_min ${sc.sMinMm2.toFixed(0)} mm²` : 'not checked',
  }
}

/** Cu vs Al for the same duty (FR-016) */
export default function MaterialComparison({ comparison }: { comparison: Comparison }) {
  const cu = cells(comparison.cu, 'Cu')
  const al = cells(comparison.al, 'Al')
  const rows: [string, keyof typeof cu][] = [
    ['Arrangement', 'size'], ['Cross-section', 'area'], ['Mass', 'mass'], ['Derated rating', 'rating'],
    ['Loss per conductor', 'loss'], ['Short-circuit', 'sc'],
  ]
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Copper vs aluminium</CardTitle></CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-1.5 pr-3 font-normal" />
              <th className="py-1.5 pr-3 font-medium">Copper</th>
              <th className="py-1.5 font-medium">Aluminium ({comparison.al.input.alGrade === '6101' ? '6101-T61' : '1350'})</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, key]) => (
              <tr key={key} className="border-b last:border-0">
                <td className="py-1.5 pr-3 text-muted-foreground">{label}</td>
                <td className="py-1.5 pr-3">{cu[key]}</td>
                <td className="py-1.5">{al[key]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
