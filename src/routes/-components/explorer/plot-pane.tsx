import SignalPlot, { type PlotRange } from '@/components/signal-plot'

import { significant } from './format'
import { markersFor } from './markers'
import { peakIn, shownSpectrum, type Result } from './result'
import { VIEWS, type Search } from './search'
import { SegmentList } from './segment-list'
import { SpectrogramPlot } from './spectrogram-plot'

type PlotPaneProps = {
  result: Result
  search: Search
  showTag: boolean
  xRange: PlotRange
  yRange: PlotRange
  /** Lowest Nyquist frequency of the signals on screen. */
  maxFrequency: number
  onSelectRange: (range: PlotRange) => void
  onReset: () => void
  onOpenSegment: (segment: number) => void
  className: string
}

export function PlotPane(props: PlotPaneProps) {
  const { result, search, showTag } = props
  const { source, analysis } = result
  const { plot } = analysis
  const segment = plot.view === 'segments' ? plot.segments[(search.segment ?? 0) - 1] : undefined
  return (
    <section aria-label={`${VIEWS[plot.view]} of ${source.title}`} className="min-w-0">
      <h2 className="mb-2 flex flex-wrap items-baseline gap-x-3 text-base">
        {showTag && <span className="figures border border-ink px-1.5 text-xs">{result.tag}</span>}
        <span className="font-semibold">{source.title}</span>
        <span className="text-xs font-normal tracking-normal text-muted">
          {source.detail}, {source.fs / 1000} kHz
          {showTag && `, ${result.span[0].toFixed(2)} to ${result.span[1].toFixed(2)} s`}
          {plot.view === 'envelope' && `, band ${plot.band[0]} to ${plot.band[1]} Hz`}
          {segment && `, segment ${search.segment} from ${segment.startTime.toFixed(3)} s`}
        </span>
      </h2>
      <PaneContent {...props} />
    </section>
  )
}

function PaneContent({
  result,
  search,
  xRange,
  yRange,
  maxFrequency,
  onSelectRange,
  onReset,
  onOpenSegment,
  className,
}: PlotPaneProps) {
  const { source, analysis, plotUnit, tag } = result
  const { plot } = analysis
  const color = tag === 'A' ? 'var(--color-trace)' : 'var(--color-ink)'
  const zoom = { xRange, onSelectRange, onReset }

  if (plot.view === 'time') {
    return (
      <SignalPlot
        {...zoom}
        className={className}
        series={[{ y: plot.y, start: plot.start, step: plot.step, color }]}
        yRange={yRange}
        xLabel="Time (s)"
        yLabel={`Acceleration (${plotUnit})`}
        description={`Time signal of ${source.title}, ${significant(xRange[0])} to ${significant(xRange[1])} s.`}
      />
    )
  }
  if (plot.view === 'spectrogram') {
    return (
      <SpectrogramPlot
        {...zoom}
        className={className}
        spectrogram={plot.spectrogram}
        start={plot.start}
        title={source.title}
        unit={plotUnit}
        top={yRange[1]}
        maxFrequency={maxFrequency}
      />
    )
  }
  const spectrum = shownSpectrum(analysis, search.segment)
  if (plot.view === 'segments' && !spectrum) {
    return (
      <SegmentList
        segments={plot.segments}
        xRange={xRange}
        top={yRange[1]}
        unit={plotUnit}
        color={color}
        onOpen={onOpenSegment}
      />
    )
  }
  if (!spectrum) return null
  return (
    <SignalPlot
      {...zoom}
      className={className}
      series={[{ y: spectrum.amplitude, step: spectrum.step, color }]}
      yRange={yRange}
      markers={markersFor(source.rpm, search)}
      xLabel="Frequency (Hz)"
      yLabel={`${plot.view === 'envelope' ? 'Envelope amplitude' : 'Amplitude'} (${plotUnit})`}
      description={`${VIEWS[plot.view]} of ${source.title}, ${significant(xRange[0])} to ${significant(xRange[1])} Hz. Largest line ${significant(peakIn(spectrum, xRange))} ${plotUnit}.`}
    />
  )
}
