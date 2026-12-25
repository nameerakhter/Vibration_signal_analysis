import { Pause, Play, Square, Volume2 } from 'lucide-react'

import { type Condition, CONDITIONS } from '@/lib/bearing'

type ControlsProps = {
  condition: Condition
  onSelect: (condition: Condition) => void
  running: boolean
  onToggleRunning: () => void
  soundStatus: 'stopped' | 'playing' | 'failed'
  /** Real length of the recording. */
  soundSeconds: number
  onToggleSound: () => void
}

const ORDER: Condition[] = ['normal', 'ball', 'inner', 'outer']

function Controls({
  condition,
  onSelect,
  running,
  onToggleRunning,
  soundStatus,
  soundSeconds,
  onToggleSound,
}: ControlsProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-3">
      <fieldset className="grid w-full grid-cols-2 border border-ink text-sm sm:flex sm:w-auto">
        <legend className="sr-only">Bearing condition</legend>
        {ORDER.map((item) => (
          <label
            key={item}
            className="flex cursor-pointer items-center gap-2 px-3 py-2.5 -outline-offset-2 hover:bg-grid has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-trace"
          >
            <input
              type="radio"
              name="condition"
              value={item}
              checked={condition === item}
              onChange={() => onSelect(item)}
              className="sr-only"
            />
            <span
              className="size-2.5 ring-1 ring-paper"
              style={{ background: CONDITIONS[item].color }}
            />
            {CONDITIONS[item].label}
          </label>
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-x-6 text-sm">
        {soundStatus === 'failed' && <p role="alert">The sound could not start.</p>}
        <button type="button" onClick={onToggleRunning} className={BUTTON}>
          {running ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
          {running ? 'Pause the bearing' : 'Run the bearing'}
        </button>
        <button type="button" onClick={onToggleSound} className={BUTTON}>
          {soundStatus === 'playing' ? (
            <Square size={16} aria-hidden />
          ) : (
            <Volume2 size={16} aria-hidden />
          )}
          {soundStatus === 'playing' ? 'Stop the sound' : `Play ${soundSeconds} s as sound`}
        </button>
      </div>
    </div>
  )
}

export default Controls

const BUTTON =
  'inline-flex min-h-10 items-center gap-2 underline decoration-rule underline-offset-4 hover:decoration-ink'
