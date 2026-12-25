import { useMemo } from 'react'

import SignalPlot, { type PlotRange } from '@/components/signal-plot'
import type { Spectrogram } from '@/lib/dsp/spectrogram'

import { DYNAMIC_RANGE, rampColor, spectrogramImage } from './spectrogram-image'

type SpectrogramPlotProps = {
  spectrogram: Spectrogram
  start: number
  title: string
  unit: string
  /** Level of the darkest color, in dB. Two plots with the same top share a scale. */
  top: number
  xRange: PlotRange
  /** Top of the frequency axis, in Hz. */
  maxFrequency: number
  onSelectRange: (range: PlotRange) => void
  onReset: () => void
  className?: string
}

export function SpectrogramPlot({
  spectrogram,
  start,
  title,
  unit,
  top,
  xRange,
  maxFrequency,
  onSelectRange,
  onReset,
  className,
}: SpectrogramPlotProps) {
  const { levels, frames, bins, timeStep, frequencyStep, windowSize } = spectrogram
  const image = useMemo(() => spectrogramImage(spectrogram, start, top), [spectrogram, start, top])

  const readout = (time: number, frequency: number) => {
    const frame = Math.floor((time - image.xRange[0]) / timeStep)
    if (frame < 0 || frame >= frames) return null
    const level = levels[frame * bins + Math.round(frequency / frequencyStep)]
    return `${time.toFixed(3)} s  ${frequency.toFixed(0)} Hz : ${level.toFixed(1)} dB`
  }

  return (
    <div>
      <SignalPlot
        className={className}
        series={[]}
        image={image}
        readout={readout}
        xRange={xRange}
        yRange={[0, maxFrequency]}
        xLabel="Time (s)"
        yLabel="Frequency (Hz)"
        description={`Spectrogram of ${title} from ${xRange[0].toFixed(3)} to ${xRange[1].toFixed(3)} s and 0 to ${maxFrequency} Hz. Loudest cell ${top.toFixed(1)} dB.`}
        onSelectRange={onSelectRange}
        onReset={onReset}
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
        <span className="figures">{(top - DYNAMIC_RANGE).toFixed(0)} dB</span>
        <span aria-hidden="true" className="flex border border-rule">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="h-3 w-4" style={{ background: rampColor(i / 11) }} />
          ))}
        </span>
        <span className="figures">{top.toFixed(0)} dB</span>
        <span>
          re 1 {unit}. {windowSize}-sample Hann window, 50 % overlap, {frequencyStep.toFixed(1)} Hz
          per line.
        </span>
      </div>
    </div>
  )
}
