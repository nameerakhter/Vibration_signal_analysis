import { use, useMemo, useRef } from 'react'

import SignalPlot, { type PlotRange } from '@/components/signal-plot'
import { extent } from '@/components/signal-plot/scale'
import { CONDITIONS, SAMPLING_RATE } from '@/lib/bearing'

import { strikeRate, strikesBetween, strongestPeak } from './kinematics'
import type { StudyRecording } from './study-data'
import { useMachineClock } from './use-machine-clock'

const WINDOW_SECONDS = 0.06

type ChartRecorderProps = {
  recording: StudyRecording
  /** The turning part of the drawing. The chart reads its time. */
  turning: React.RefObject<HTMLElement | null>
  running: boolean
  className: string
}

function ChartRecorder({ recording, turning, running, className }: ChartRecorderProps) {
  const signal = use(recording.signal)
  const { label, color } = CONDITIONS[recording.condition]
  const rate = strikeRate(recording.condition, recording.rpm)
  const chart = useRef<HTMLDivElement>(null)
  const elapsed = useMachineClock(turning, chart, running)
  const from = elapsed % (recording.samples / SAMPLING_RATE - WINDOW_SECONDS)
  const seconds = from + WINDOW_SECONDS
  const anchor = useMemo(
    () => strongestPeak(signal, WINDOW_SECONDS * SAMPLING_RATE, SAMPLING_RATE),
    [signal],
  )
  const strikes = rate ? strikesBetween(from, seconds, anchor, rate) : []

  return (
    <div ref={chart}>
      <SignalPlot
        series={[{ y: signal, step: 1000 / SAMPLING_RATE, color }]}
        xRange={[from * 1000, seconds * 1000]}
        yRange={symmetricRange(signal)}
        xLabel="Time in the recording (ms)"
        yLabel="Acceleration (g)"
        markers={strikes.map((time) => ({ x: time * 1000, label: '', color: 'var(--color-ink)' }))}
        description={`Drive-end acceleration, ${label}, 60 milliseconds at a time${rate ? ', with predicted strikes marked' : ''}.`}
        className={className}
      />
    </div>
  )
}

export default ChartRecorder

const ranges = new WeakMap<Float32Array, PlotRange>()

/** Fixed for the whole recording, so the scale does not move while the paper runs. */
function symmetricRange(signal: Float32Array): PlotRange {
  const known = ranges.get(signal)
  if (known) return known
  const [min, max] = extent(signal)
  const peak = Math.max(-min, max) * 1.08
  const range: PlotRange = [-peak, peak]
  ranges.set(signal, range)
  return range
}
