import { useState } from 'react'

import { BEARING, type Condition, faultFrequencies, SAMPLING_RATE } from '@/lib/bearing'

import BearingDrawing from './bearing-drawing'
import ChartRecorder, { WINDOW_SECONDS } from './chart-recorder'
import Controls from './controls'
import DimensionLabels from './dimension-labels'
import FigureCaption from './figure-caption'
import { poseAt, strikeRate } from './kinematics'
import SignalBoundary from './signal-boundary'
import type { StudyData } from './study-data'
import { SLOWDOWN, useMachineClock } from './use-machine-clock'
import { useSignalSound } from './use-signal-sound'

type ApparatusProps = React.PropsWithChildren<{ data: StudyData }>

const RECORDER_HEIGHT = 'h-60'

/** The opening figure. The children are the title block that sits beside the drawing. */
function Apparatus({ data, children }: ApparatusProps) {
  const [condition, setCondition] = useState<Condition>('outer')
  const [running, setRunning] = useState(prefersMotion)
  const recording = data[condition]
  const { seconds, figure } = useMachineClock(
    running,
    WINDOW_SECONDS,
    recording.samples / SAMPLING_RATE,
  )
  const sound = useSignalSound()
  const rate = strikeRate(condition, recording.rpm)

  const selectCondition = (next: Condition) => {
    setCondition(next)
    if (sound.status === 'playing') void sound.play(data[next].signal)
  }

  return (
    <div ref={figure} className="[--d:100vw] lg:[--d:max(34rem,min(58vw,46rem,84svh))]">
      <div className="relative overflow-hidden border-b border-ink lg:min-h-[calc(var(--d)*0.745)]">
        <div className="mx-auto max-w-[88rem] px-4 sm:px-8">
          <div className="relative z-10 py-8 lg:w-[calc(100%-var(--d)-4rem)] lg:py-10">
            {children}
          </div>
        </div>
        <div className="relative mx-auto max-w-[88rem] lg:absolute lg:inset-x-0 lg:top-0">
          <div className="@container relative ml-auto size-(--d) lg:mt-[calc(var(--d)*-0.262)] lg:mr-14">
            <BearingDrawing
              condition={condition}
              pose={poseAt(seconds, recording.rpm)}
              strikes={rate && rate * seconds}
            />
            <Rates condition={condition} rpm={recording.rpm} />
            <DimensionLabels />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[88rem] px-4 sm:px-8">
        <Controls
          condition={condition}
          onSelect={selectCondition}
          running={running}
          onToggleRunning={() => setRunning(!running)}
          soundStatus={sound.status}
          soundSeconds={Math.round(recording.samples / SAMPLING_RATE)}
          onToggleSound={() =>
            sound.status === 'playing' ? sound.stop() : void sound.play(recording.signal)
          }
        />
        <figure>
          <SignalBoundary resetKey={recording.loadKey} className={RECORDER_HEIGHT}>
            <ChartRecorder recording={recording} seconds={seconds} className={RECORDER_HEIGHT} />
          </SignalBoundary>
          <div className="mt-4 grid gap-x-10 gap-y-3 lg:grid-cols-2">
            <FigureCaption label="Figure 1">
              {BEARING.name}, cut through the ball centres, drawn from its real dimensions in
              inches.{' '}
              <span className="lg:hidden">
                Bore {BEARING.insideDiameter}, outside {BEARING.outsideDiameter}, pitch{' '}
                {BEARING.pitchDiameter}, balls {BEARING.ballDiameter}.{' '}
              </span>
              {condition !== 'normal' &&
                'The defect is 0.007 wide and 0.011 deep, drawn to scale inside the circle. '}
              The cage thickness and the direction of rotation are our choice. Below it, CWRU file{' '}
              {recording.cwruFile}, recorded at {recording.rpm.toLocaleString('en')} rpm and 0 hp.{' '}
              {recording.sourceRate !== SAMPLING_RATE && 'It is resampled from 48 kHz to 12 kHz. '}
              Drawing and recording both run {SLOWDOWN} times slower than the machine.
            </FigureCaption>
            <p className="max-w-[72ch] text-sm text-muted">
              {STRIKE_NOTE[condition]} The data does not say where the balls were when the recording
              started. The drawing and the trace therefore share a speed, not a position.
            </p>
          </div>
        </figure>
      </div>
    </div>
  )
}

export default Apparatus

const STRIKE_NOTE: Record<Condition, string> = {
  normal:
    'This bearing has no defect, so no strikes are predicted. The vertical scale is much finer than for the outer race fault.',
  ball: 'Dashed lines are predicted strikes, spaced from the geometry and started at the largest peak in the first 60 ms. The peaks in this recording do not follow them.',
  inner:
    'Dashed lines are predicted strikes, spaced from the geometry and started at the largest peak in the first 60 ms. Many peaks fall close to a line, but their height changes from strike to strike.',
  outer:
    'Dashed lines are predicted strikes, spaced from the geometry and started at the largest peak in the first 60 ms. The peaks keep close to this spacing. The prediction is not exact, so they drift apart slowly.',
}

function Rates({ condition, rpm }: { condition: Condition; rpm: number }) {
  const frequencies = faultFrequencies(rpm)
  const strikes = strikeRate(condition, rpm)
  const rows = [
    ['Shaft', frequencies.shaft],
    ['Cage', frequencies.cage],
    ['Ball spin', frequencies.ball / 2],
  ] as const
  return (
    <dl className="absolute top-1/2 left-1/2 grid w-[36%] sm:w-[32%] -translate-1/2 sm:top-[53%] sm:translate-y-0 grid-cols-[1fr_auto] gap-x-3 text-xs @min-[44rem]:text-sm">
      {rows.map(([name, value]) => (
        <div key={name} className="col-span-2 grid grid-cols-subgrid">
          <dt>{name}</dt>
          <dd className="figures text-right">{value.toFixed(1)} Hz</dd>
        </div>
      ))}
      <div className="col-span-2 mt-1 grid grid-cols-subgrid border-t border-ink pt-1">
        <dt>Strikes</dt>
        <dd className="figures text-right">{strikes ? `${strikes.toFixed(1)} Hz` : 'none'}</dd>
      </div>
    </dl>
  )
}

function prefersMotion() {
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
