'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { AmpacityResult } from '@/types/busbar'

/** Step-by-step derating breakdown (FR-007, US3) */
export default function FactorTable({ rating, designCurrent }: { rating: AmpacityResult; designCurrent: number }) {
  const product = rating.factors.reduce((p, f) => p * f.value, 1)
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Calculation breakdown</CardTitle></CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-1.5 pr-3 font-normal">Factor</th>
              <th className="py-1.5 pr-3 font-normal text-right">Value</th>
              <th className="py-1.5 pr-3 font-normal">Basis</th>
              <th className="py-1.5 font-normal">Reference</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b">
              <td className="py-1.5 pr-3 font-medium">I_base</td>
              <td className="py-1.5 pr-3 text-right font-mono">{rating.baseRating.toFixed(0)} A</td>
              <td className="py-1.5 pr-3">35 °C air, 65 °C bar, bare, edgewise, single bar</td>
              <td className="py-1.5">{rating.ratingSource === 'DIN table' ? 'DIN 43671 / 43670 table' : 'Fit to DIN 43671 data (max error 3.3 %)'}</td>
            </tr>
            {rating.factors.map((f) => (
              <tr key={f.key} className="border-b">
                <td className="py-1.5 pr-3">
                  {f.label}{' '}
                  {f.engineeringDefault && <Badge variant="outline" className="ml-1 text-[10px] px-1 py-0" title="Engineering default — verify">E</Badge>}
                </td>
                <td className="py-1.5 pr-3 text-right font-mono">{f.value.toFixed(3)}</td>
                <td className="py-1.5 pr-3">{f.basis}</td>
                <td className="py-1.5 text-muted-foreground">{f.reference}</td>
              </tr>
            ))}
            <tr className="border-b">
              <td className="py-1.5 pr-3 font-medium">Π factors</td>
              <td className="py-1.5 pr-3 text-right font-mono">{product.toFixed(3)}</td>
              <td colSpan={2} />
            </tr>
            <tr>
              <td className="py-1.5 pr-3 font-semibold">I_derated</td>
              <td className="py-1.5 pr-3 text-right font-mono font-semibold">{rating.deratedRating.toFixed(0)} A</td>
              <td colSpan={2} className={rating.pass ? 'text-green-700 dark:text-green-400' : 'text-destructive'}>
                {rating.pass ? '≥' : '<'} Ib {designCurrent} A — utilisation {(rating.utilisation * 100).toFixed(1)} %
              </td>
            </tr>
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
