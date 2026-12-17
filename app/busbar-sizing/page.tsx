import type { Metadata } from 'next'
import BusbarTool from './BusbarTool'

export const metadata: Metadata = {
  title: 'Busbar Sizing Calculator (Cu / Al, IEC & UL) | ElectroMate',
  description:
    'Size copper and aluminium rectangular busbars for LV panels and switchboards: DIN 43671 ratings with temperature, enclosure, orientation, parallel-bar and altitude derating, IEC 61439-1 / UL 891 temperature rise, IEC 60865-1 short-circuit thermal and mechanical withstand, support spacing, neutral and PE sizing, voltage drop, clearances and PDF report.',
  keywords: [
    'busbar sizing calculator',
    'copper busbar current rating',
    'aluminium busbar size',
    'DIN 43671',
    'IEC 61439-1 temperature rise',
    'UL 891 busbar',
    'IEC 60865-1 short circuit busbar',
    'busbar support spacing',
  ],
}

export default function BusbarSizingPage() {
  return (
    <main className="container mx-auto px-4 py-8 max-w-7xl">
      <BusbarTool />
    </main>
  )
}
