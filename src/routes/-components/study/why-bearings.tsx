import { use } from 'react'

import SignalPlot from '@/components/signal-plot'
import { type Condition, CONDITIONS, faultFrequencies, SAMPLING_RATE } from '@/lib/bearing'

import FigureCaption from './figure-caption'
import Section from './section'
import SignalBoundary from './signal-boundary'
import type { StudyData, StudyRecording } from './study-data'

const ORDER: Condition[] = ['normal', 'ball', 'inner', 'outer']
const PANEL_HEIGHT = 'h-64'

function WhyBearings({ data }: { data: StudyData }) {
  return (
    <Section
      id="why"
      title="A small pit makes a repeating knock"
      intro={
        <>
          <p>
            Ball bearings carry the turning shaft of a motor. When a ball rolls over a pit in the
            steel, the contact is lost and regained. That gives a short impact, and the housing
            rings and settles until the next one.
          </p>
          <p>
            The geometry fixes how often this happens. A ball rolls between a still outer ring and a
            turning inner ring, so the cage turns slower than half the shaft speed. The strike rate
            then depends on which part is damaged.
          </p>
        </>
      }
    >
      <StrikeRates rpm={data.outer.rpm} />
      <figure className="mt-14">
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
          {ORDER.map((condition) => (
            <SignalBoundary key={condition} resetKey={data[condition].loadKey} className="h-78">
              <Panel recording={data[condition]} />
            </SignalBoundary>
          ))}
        </div>
        <FigureCaption label="Figure 2" className="mt-5">
          The first 60 ms of four recordings at 0 hp, all on one vertical scale. The normal
          recording is resampled from 48 kHz to 12 kHz. RMS and peak are computed in your browser
          from the whole recording, which is {seconds(data.normal)} s for normal and{' '}
          {seconds(data.outer)} s for the others. By RMS, the ball fault is the closest to the
          normal bearing. The published results show the same pair being confused most often.
        </FigureCaption>
      </figure>
    </Section>
  )
}

export default WhyBearings

function StrikeRates({ rpm }: { rpm: number }) {
  const rates = faultFrequencies(rpm)
  const rows = [
    ['Outer race', '(n / 2) f (1 − d/D)', rates.outer],
    ['Inner race', '(n / 2) f (1 + d/D)', rates.inner],
    ['Ball, both races', 'f (D/d) (1 − d²/D²)', rates.ball],
  ] as const
  return (
    <div className="mt-10 grid gap-x-10 lg:grid-cols-12">
      <table className="w-full text-left lg:col-span-7 lg:col-start-6">
        <caption className="mb-3 text-left text-sm text-muted">
          Predicted strikes at {rpm.toLocaleString('en')} rpm, for f = {rates.shaft.toFixed(2)} Hz
          shaft speed, n = 9 balls, d = 0.3126 in ball and D = 1.537 in pitch diameter. Zero contact
          angle, no slip.
        </caption>
        <thead className="border-b border-ink text-sm">
          <tr>
            <th className="py-1.5 pr-4 font-semibold">Damaged part</th>
            <th className="hidden py-1.5 pr-4 font-semibold sm:table-cell">Strike rate</th>
            <th className="py-1.5 pr-4 text-right font-semibold">Rate (Hz)</th>
            <th className="py-1.5 text-right font-semibold">Gap (ms)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([part, formula, rate]) => (
            <tr key={part} className="border-b border-rule">
              <th className="py-2 pr-4 font-normal">{part}</th>
              <td className="hidden py-2 pr-4 sm:table-cell">{formula}</td>
              <td className="figures py-2 pr-4 text-right">{rate.toFixed(1)}</td>
              <td className="figures py-2 text-right">{(1000 / rate).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Panel({ recording }: { recording: StudyRecording }) {
  const signal = use(recording.signal)
  const { label, color } = CONDITIONS[recording.condition]
  const { rms, peak } = measure(signal)
  return (
    <div>
      <h3 className="flex items-center gap-2 text-lg">
        <span className="size-2.5" style={{ background: color }} />
        {label}
      </h3>
      <SignalPlot
        series={[{ y: signal, step: 1000 / SAMPLING_RATE, color }]}
        xRange={[0, 60]}
        yRange={[-4, 4]}
        xLabel="Time (ms)"
        yLabel="g"
        description={`${label}: acceleration over 60 milliseconds. RMS ${rms.toFixed(3)} g, peak ${peak.toFixed(2)} g.`}
        className={PANEL_HEIGHT}
      />
      <dl className="mt-2 flex gap-6 pl-[60px] text-sm">
        <div className="flex gap-2">
          <dt className="text-muted">RMS</dt>
          <dd className="figures">{rms.toFixed(3)} g</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted">Peak</dt>
          <dd className="figures">{peak.toFixed(2)} g</dd>
        </div>
      </dl>
    </div>
  )
}

function seconds(recording: StudyRecording) {
  return Math.round(recording.samples / SAMPLING_RATE)
}

function measure(signal: Float32Array) {
  let squares = 0
  let peak = 0
  for (const value of signal) {
    squares += value * value
    peak = Math.max(peak, Math.abs(value))
  }
  return { rms: Math.sqrt(squares / signal.length), peak }
}
