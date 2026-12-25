import { CONDITIONS, SAMPLING_RATE, type Condition } from '@/lib/bearing'

import { ClassName } from './class-mark'
import { describePosition, SCRUB_STEP } from './position'
import Slider from './slider'

export type Selection = { condition: Condition; load: Load }
type Load = (typeof LOADS)[number]

const LOADS = [0, 1, 2, 3] as const
const CONDITION_ORDER = ['normal', 'ball', 'inner', 'outer'] as const
const OPTION =
  'flex min-h-11 cursor-pointer items-center border border-rule px-3 text-sm hover:border-muted has-checked:border-ink has-checked:bg-sheet has-checked:font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-trace'

type ControlsProps = {
  condition: Condition
  load: number
  trainingLoad: number
  start: number
  starts: number[]
  noise: number
  /** Start samples of the test windows this model gets wrong. */
  misread: number[]
  onSelect: (selection: Partial<Selection>) => void
  onStart: (start: number) => void
  onNoise: (noise: number) => void
}

function Controls(props: ControlsProps) {
  const { condition, load, trainingLoad, start, starts, noise, misread } = props
  return (
    <div className="grid content-start gap-7 lg:sticky lg:top-20 lg:self-start">
      <fieldset>
        <legend className="mb-2 font-semibold">Bearing condition</legend>
        <div className="grid grid-cols-2 gap-2">
          {CONDITION_ORDER.map((item) => (
            <label key={item} className={OPTION}>
              <input
                type="radio"
                name="condition"
                className="sr-only"
                checked={item === condition}
                onChange={() => props.onSelect({ condition: item })}
              />
              <ClassName condition={item} />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 font-semibold">Motor load</legend>
        <div className="grid grid-cols-4 gap-2">
          {LOADS.map((item) => (
            <label key={item} className={OPTION}>
              <input
                type="radio"
                name="load"
                className="sr-only"
                checked={item === load}
                onChange={() => props.onSelect({ load: item })}
              />
              {item} hp
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">
          The model was trained at {trainingLoad} hp.
          {load !== trainingLoad && ` It has never seen a recording at ${load} hp.`}
        </p>
      </fieldset>

      <div>
        <Slider
          label="Position in the held-out part"
          min={starts[0]}
          max={starts[starts.length - 1]}
          step={SCRUB_STEP}
          value={start}
          valueText={`${describePosition(start, starts)}, ${(start / SAMPLING_RATE).toFixed(2)} seconds`}
          marks={misread}
          onChange={props.onStart}
        />
        <p className="flex justify-between gap-4 text-sm text-muted">
          <span>{describePosition(start, starts)}</span>
          <span className="figures">{(start / SAMPLING_RATE).toFixed(3)} s</span>
        </p>
        <Misread {...props} />
      </div>

      <div>
        <Slider
          label="Added noise"
          min={0}
          max={2}
          step={0.1}
          value={noise}
          valueText={`${Math.round(noise * 100)} percent of the vibration level`}
          onChange={props.onNoise}
        />
        <p className="flex justify-between gap-4 text-sm text-muted">
          <span>Share of the window's RMS vibration</span>
          <span className="figures">{Math.round(noise * 100)} %</span>
        </p>
      </div>
    </div>
  )
}

export default Controls

function Misread({ condition, load, misread, start, starts, noise, onStart }: ControlsProps) {
  const subject = noise > 0 ? 'Without added noise, the model' : 'The model'
  if (misread.length === 0) {
    return (
      <p className="mt-3 text-sm">
        {subject} reads all {starts.length} test windows of this recording correctly.
      </p>
    )
  }
  const next = misread.find((item) => item > start) ?? misread[0]
  return (
    <>
      <p className="mt-3 text-sm">
        {subject} misreads {misread.length} of the {starts.length} test windows of this recording (
        {CONDITIONS[condition].label.toLowerCase()}, {load} hp).{' '}
        {misread.length === 1 ? 'The tick above marks it.' : 'The ticks above mark them.'}
      </p>
      <button
        type="button"
        className="mt-3 min-h-11 border border-ink px-4 text-sm hover:bg-ink hover:text-paper"
        onClick={() => onStart(next)}
      >
        {misread.length === 1 ? 'Go to the misread window' : 'Go to the next misread window'}
      </button>
    </>
  )
}
