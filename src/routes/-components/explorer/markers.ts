import type { PlotMarker } from '@/components/signal-plot'
import { CONDITIONS, faultFrequencies } from '@/lib/bearing'
import { largestPeak, type Spectrum } from '@/lib/dsp/spectrum'

import type { MarkerKind, Search } from './search'

export const MARKERS: Record<MarkerKind, { name: string; symbol: string; color: string }> = {
  shaft: { name: 'Shaft speed', symbol: 'Shaft', color: 'var(--color-ink)' },
  outer: { name: 'Outer race', symbol: 'BPFO', color: CONDITIONS.outer.color },
  inner: { name: 'Inner race', symbol: 'BPFI', color: CONDITIONS.inner.color },
  ball: { name: 'Ball', symbol: '2×BSF', color: CONDITIONS.ball.color },
  cage: { name: 'Cage', symbol: 'FTF', color: 'var(--color-muted)' },
}

export const MARKER_KINDS: MarkerKind[] = ['shaft', 'outer', 'inner', 'ball', 'cage']

/** Slip moves the real lines by about 1 to 2 % from the calculated ones. */
export const TOLERANCE = 0.02

export function markersFor(rpm: number | undefined, search: Pick<Search, 'marks' | 'harmonics'>) {
  if (!rpm) return []
  const frequencies = faultFrequencies(rpm)
  return MARKER_KINDS.filter((kind) => search.marks.includes(kind)).flatMap((kind) =>
    Array.from({ length: search.harmonics }, (_, i): PlotMarker => ({
      x: frequencies[kind] * (i + 1),
      label: harmonicLabel(kind, i + 1),
      color: MARKERS[kind].color,
    })),
  )
}

/** Largest line within the tolerance of a marker, never narrower than one bin on each side. */
export function peakAtMarker(spectrum: Spectrum, frequency: number) {
  const reach = Math.max(frequency * TOLERANCE, spectrum.step)
  return largestPeak(spectrum, frequency - reach, frequency + reach)
}

function harmonicLabel(kind: MarkerKind, order: number) {
  if (kind === 'ball') return `${2 * order}×BSF`
  return order === 1 ? MARKERS[kind].symbol : `${order}×${MARKERS[kind].symbol}`
}
