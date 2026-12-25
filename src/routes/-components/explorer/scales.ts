import type { PlotRange } from '@/components/signal-plot'
import { extent } from '@/components/signal-plot/scale'

import { peakIn, shownSpectrum, type Result } from './result'
import { loudestLevel } from './spectrogram-image'

/** Room above the tallest line for the marker labels. */
const LABEL_SPACE = 1.2

/** Vertical ranges per result. Results in the same unit share one range. */
export function verticalRanges(
  results: Result[],
  xRange: PlotRange,
  segment: number | undefined,
): PlotRange[] {
  const own = results.map((result) => verticalRange(result, xRange, segment))
  if (results.some((result) => result.plotUnit !== results[0].plotUnit)) return own
  const shared: PlotRange = [
    Math.min(...own.map((range) => range[0])),
    Math.max(...own.map((range) => range[1])),
  ]
  return own.map(() => shared)
}

function verticalRange(
  { analysis }: Result,
  xRange: PlotRange,
  segment: number | undefined,
): PlotRange {
  const { plot } = analysis
  if (plot.view === 'time') {
    const first = Math.max(0, Math.floor((xRange[0] - plot.start) / plot.step))
    const last = Math.min(plot.y.length, Math.ceil((xRange[1] - plot.start) / plot.step) + 1)
    const [min, max] = extent(plot.y, first, last)
    const pad = (max - min) * 0.06 || 1
    return [min - pad, max + pad]
  }
  if (plot.view === 'spectrogram') return [0, loudestLevel(plot.spectrogram)]
  const single = shownSpectrum(analysis, segment)
  if (single) return [0, peakIn(single, xRange) * LABEL_SPACE || 1]
  if (plot.view !== 'segments') return [0, 1]
  return [0, Math.max(...plot.segments.map((item) => peakIn(item, xRange))) || 1]
}
