import { use, useMemo } from 'react'

import SignalPlot from '@/components/signal-plot'
import { extent } from '@/components/signal-plot/scale'
import { CONDITIONS, SAMPLING_RATE, type Condition } from '@/lib/bearing'
import type { Model, TestWindow } from '@/lib/model/data'
import { runModel, WINDOW } from '@/lib/model/inference'

import ActivationMaps from './activation-maps'
import { addNoise } from './noise'
import PcaScatter from './pca-scatter'
import PcaValues from './pca-values'
import { describePosition } from './position'
import Verdict from './verdict'
import VotesTable from './votes-table'

type StagesProps = {
  model: Model
  loadWindows: TestWindow[]
  condition: Condition
  load: number
  signal: Promise<Float32Array>
  start: number
  starts: number[]
  noise: number
}

function Stages({
  model,
  loadWindows,
  condition,
  load,
  signal,
  start,
  starts,
  noise,
}: StagesProps) {
  const samples = use(signal)
  const { window, inference, milliseconds } = useMemo(
    () => timeInference(model, addNoise(samples.slice(start, start + WINDOW), noise)),
    [model, samples, start, noise],
  )

  return (
    <div className="min-w-0">
      <Verdict
        votes={inference.votes}
        predicted={inference.predicted}
        truth={condition}
        noise={noise}
      />
      <section className="mt-10">
        <h2 className="font-wide text-2xl">Input window</h2>
        <p className="mt-2 max-w-prose text-muted">
          {WINDOW} samples of drive-end acceleration, or{' '}
          {((WINDOW / SAMPLING_RATE) * 1000).toFixed(1)} ms at 12 kHz.{' '}
          {condition === 'normal' &&
            'CWRU recorded the normal bearing at 48 kHz, and we resampled it to 12 kHz. '}
          {noise === 0 && 'The vertical scale covers the whole held-out part of this recording.'}
        </p>
        <SignalPlot
          className="mt-5 h-64"
          series={[
            {
              y: window,
              start: start / SAMPLING_RATE,
              step: 1 / SAMPLING_RATE,
              color: 'var(--color-trace)',
            },
          ]}
          xRange={[start / SAMPLING_RATE, (start + WINDOW - 1) / SAMPLING_RATE]}
          yRange={noise === 0 ? extent(samples, starts[0]) : undefined}
          xLabel="time in recording, s"
          yLabel="acceleration, g"
          description={`${CONDITIONS[condition].label} at ${load} hp. ${describePosition(start, starts)}.`}
        />
      </section>
      <ActivationMaps
        activations={inference.activations}
        scaleMax={model.activationMax}
        milliseconds={milliseconds}
      />
      <div className="mt-14 grid gap-x-12 gap-y-14 xl:grid-cols-2">
        <PcaValues values={inference.pca} activeFeatures={model.activeFeatures} />
        <PcaScatter
          windows={loadWindows}
          current={[inference.pca[0], inference.pca[1]]}
          explainedVariance={model.explainedVariance}
          load={load}
        />
      </div>
      <VotesTable votes={inference.votes} classes={model.classes} />
    </div>
  )
}

export default Stages

function timeInference(model: Model, window: Float32Array) {
  const before = performance.now()
  const inference = runModel(model, window)
  return { window, inference, milliseconds: performance.now() - before }
}
