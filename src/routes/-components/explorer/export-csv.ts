import type { PlotRange } from '@/components/signal-plot'

import { shownSpectrum, type Result } from './result'

type Column = { header: string; values: ArrayLike<number> }

/** Saves what the plots show: the visible range, one block of columns for each trace. */
export function exportCsv(results: Result[], xRange: PlotRange, segment: number | undefined) {
  const columns = results.flatMap((result) => columnsFor(result, xRange, segment))
  const view = results[0].analysis.plot.view
  const ids = results.map((result) => result.source.id.replaceAll(/[^\w-]+/g, '-')).join('-vs-')
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([toCsv(columns)], { type: 'text/csv' }))
  link.href = url
  link.download = `${ids}-${view}${segment ? `-${segment}` : ''}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Columns can differ in length; the short ones end with empty cells. */
export function toCsv(columns: Column[]) {
  const rows = Math.max(...columns.map((column) => column.values.length))
  const lines = [columns.map((column) => column.header).join(',')]
  for (let row = 0; row < rows; row++) {
    lines.push(columns.map(({ values }) => (row < values.length ? values[row] : '')).join(','))
  }
  return `${lines.join('\n')}\n`
}

function columnsFor(result: Result, xRange: PlotRange, segment: number | undefined): Column[] {
  const { plot } = result.analysis
  const unit = result.plotUnit.replaceAll(' ', '_')
  const name = (quantity: string) => `${result.tag}_${quantity}`
  if (plot.view === 'time') {
    return line(plot.y, plot.start, plot.step, xRange, name('time_s'), name(`signal_${unit}`))
  }
  if (plot.view === 'spectrogram') return spectrogramColumns(result, xRange)
  const single = shownSpectrum(result.analysis, segment)
  if (single) {
    return line(
      single.amplitude,
      0,
      single.step,
      xRange,
      name('frequency_hz'),
      name(`amplitude_${unit}`),
    )
  }
  if (plot.view !== 'segments') return []
  return plot.segments.flatMap(({ amplitude, step }, i) =>
    line(
      amplitude,
      0,
      step,
      xRange,
      name(`segment${i + 1}_frequency_hz`),
      name(`segment${i + 1}_amplitude_${unit}`),
    ),
  )
}

function line(
  y: Float32Array | Float64Array,
  start: number,
  step: number,
  [from, to]: PlotRange,
  xHeader: string,
  yHeader: string,
): Column[] {
  const first = Math.max(0, Math.ceil((from - start) / step - 1e-6))
  const last = Math.min(y.length - 1, Math.floor((to - start) / step + 1e-6))
  const length = Math.max(0, last - first + 1)
  const x = Array.from({ length }, (_, i) => Number((start + (first + i) * step).toPrecision(12)))
  return [
    { header: xHeader, values: x },
    { header: yHeader, values: y.subarray(first, first + length) },
  ]
}

function spectrogramColumns(result: Result, [from, to]: PlotRange): Column[] {
  const { plot } = result.analysis
  if (plot.view !== 'spectrogram') return []
  const { levels, frames, bins, timeStep, frequencyStep } = plot.spectrogram
  const time: number[] = []
  const frequency: number[] = []
  const level: number[] = []
  for (let frame = 0; frame < frames; frame++) {
    const center = plot.start + (frame + 1) * timeStep
    if (center < from || center > to) continue
    for (let bin = 0; bin < bins; bin++) {
      time.push(Number(center.toPrecision(9)))
      frequency.push(bin * frequencyStep)
      level.push(levels[frame * bins + bin])
    }
  }
  const unit = result.plotUnit.replaceAll(' ', '_')
  return [
    { header: `${result.tag}_time_s`, values: time },
    { header: `${result.tag}_frequency_hz`, values: frequency },
    { header: `${result.tag}_level_db_re_1_${unit}`, values: level },
  ]
}
