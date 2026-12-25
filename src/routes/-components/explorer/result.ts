import type { PlotRange } from '@/components/signal-plot'
import type { Spectrum } from '@/lib/dsp/spectrum'

import type { Analysis } from './analyze'
import type { Search } from './search'
import type { Source } from './source'

export type Result = {
  tag: 'A' | 'B'
  source: Source
  analysis: Analysis
  /** First and last moment of the analyzed part, in seconds. */
  span: [number, number]
  /** Unit of the plotted values; the readings always use source.unit. */
  plotUnit: string
}

/** Default end of the envelope axis, in Hz. */
const ENVELOPE_VIEW = 500

/** Without a zoom, spectra end at the lowest Nyquist frequency, where every signal has data. */
export function visibleRange(results: Result[], { from, to }: Pick<Search, 'from' | 'to'>) {
  const domains = results.map(domain)
  const full: PlotRange = [
    Math.min(...domains.map((range) => range[0])),
    Math.max(...domains.map((range) => range[1])),
  ]
  const isTime = 'start' in results[0].analysis.plot
  const sharedEnd = isTime ? full[1] : Math.min(...domains.map((range) => range[1]))
  const start = Math.max(full[0], from ?? full[0])
  const isEnvelope = results[0].analysis.plot.view === 'envelope'
  const end = Math.min(full[1], to ?? (isEnvelope ? Math.max(ENVELOPE_VIEW, start * 2) : sharedEnd))
  return end > start ? ([start, end] as PlotRange) : full
}

function domain({ source, analysis: { plot, duration } }: Result): PlotRange {
  switch (plot.view) {
    case 'time':
    case 'spectrogram':
      return [plot.start, plot.start + duration]
    case 'envelope':
      return [0, Math.min(source.fs / 2, plot.band[1] - plot.band[0])]
    case 'spectrum':
    case 'segments':
      return [0, source.fs / 2]
  }
}

/** The spectrum on screen, when the plot shows exactly one. */
export function shownSpectrum({ plot }: Analysis, segment: number | undefined) {
  if (plot.view === 'spectrum' || plot.view === 'envelope') return plot.spectrum
  if (plot.view === 'segments' && segment) return plot.segments[segment - 1]
  return undefined
}

export function peakIn({ amplitude, step }: Spectrum, [from, to]: PlotRange) {
  let peak = 0
  const last = Math.min(amplitude.length - 1, Math.floor(to / step))
  for (let k = Math.ceil(from / step); k <= last; k++) peak = Math.max(peak, amplitude[k])
  return peak
}
