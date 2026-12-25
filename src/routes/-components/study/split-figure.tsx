import { use } from 'react'

import { extent } from '@/components/signal-plot/scale'
import { cn } from '@/lib/utils'

import type { StudyRecording } from './study-data'
import Trace from './trace'
import { SAMPLES, SPLIT, STRIDE, WINDOW, windowStarts } from './windows'

const TRAIN_STARTS = windowStarts(0, SPLIT)
const TEST_STARTS = windowStarts(SPLIT, SAMPLES)
const SHOWN_WINDOWS = [...TRAIN_STARTS.slice(-3), ...TEST_STARTS.slice(0, 3)]
const ZOOM_FROM = SHOWN_WINDOWS[0]
const ZOOM_TO = SHOWN_WINDOWS[5] + WINDOW
const UNUSED = SPLIT - (TRAIN_STARTS[TRAIN_STARTS.length - 1] + WINDOW)

const inRecording = (sample: number) => (sample / SAMPLES) * 100
const inZoom = (sample: number) => ((sample - ZOOM_FROM) / (ZOOM_TO - ZOOM_FROM)) * 100
const format = (value: number) => value.toLocaleString('en')

/** Recording, split, windows and scaling, each row an enlargement of the row above. */
function SplitFigure({ recording }: { recording: StudyRecording }) {
  const signal = use(recording.signal)
  const [min, max] = extent(signal)
  const [windowMin, windowMax] = extent(signal, SPLIT, SPLIT + WINDOW)
  const parts = [
    { name: 'Train', from: 0, to: SPLIT, windows: TRAIN_STARTS.length, tone: 'text-ink' },
    { name: 'Test', from: SPLIT, to: SAMPLES, windows: TEST_STARTS.length, tone: 'text-trace' },
  ]

  return (
    <div>
      <div className="flex">
        {parts.map((part) => (
          <div key={part.name} style={{ width: `${inRecording(part.to - part.from)}%` }}>
            <p className="text-sm sm:text-base">
              <span className="font-semibold">{part.name}</span>
              <span className="block text-muted sm:ml-3 sm:inline">
                {format(part.to - part.from)} samples
              </span>
            </p>
            <Dimension className="mt-1 h-3" />
            <div className={cn('h-24', part.tone)}>
              <Trace signal={signal} from={part.from} to={part.to} low={min} high={max} />
            </div>
          </div>
        ))}
      </div>

      <Enlarge from={inRecording(ZOOM_FROM)} to={inRecording(ZOOM_TO)} />

      <div className="relative h-32">
        {parts.map((part) => (
          <div
            key={part.name}
            className={cn('absolute inset-y-0', part.tone)}
            style={{
              left: `${inZoom(Math.max(part.from, ZOOM_FROM))}%`,
              right: `${100 - inZoom(Math.min(part.to, ZOOM_TO))}%`,
            }}
          >
            <Trace
              signal={signal}
              from={Math.max(part.from, ZOOM_FROM)}
              to={Math.min(part.to, ZOOM_TO)}
              low={min}
              high={max}
            />
          </div>
        ))}
        <div
          className="absolute -top-2 -bottom-18 w-px bg-ink"
          style={{ left: `${inZoom(SPLIT)}%` }}
        />
      </div>
      <div className="relative h-20">
        {SHOWN_WINDOWS.map((start, index) => (
          <div
            key={start}
            className={cn('absolute', index % 3 === 1 ? 'top-10' : 'top-2')}
            style={{ left: `${inZoom(start)}%`, width: `${inZoom(ZOOM_FROM + WINDOW)}%` }}
          >
            <Dimension className="h-3" />
            <p className="figures text-center text-xs">{format(WINDOW)}</p>
          </div>
        ))}
      </div>
      <p className="max-w-[72ch] text-sm text-muted">
        Windows of {format(WINDOW)} samples start every {STRIDE} samples. No window crosses the
        split; the last {UNUSED} training samples stay unused. Over four classes this gives{' '}
        {TRAIN_STARTS.length * 4} training windows and {TEST_STARTS.length * 4} test windows.
      </p>

      <Enlarge from={inZoom(SPLIT)} to={inZoom(SPLIT + WINDOW)} />

      <div className="relative border-y border-dashed border-muted text-trace">
        <div className="h-28">
          <Trace
            signal={signal}
            from={SPLIT}
            to={SPLIT + WINDOW}
            low={windowMin}
            high={windowMax}
          />
        </div>
        <span className="figures absolute top-0 left-0 bg-paper pr-2 text-xs text-ink">max</span>
        <span className="figures absolute bottom-0 left-0 bg-paper pr-2 text-xs text-ink">min</span>
      </div>
      <p className="mt-2 max-w-[72ch] text-sm text-muted">
        The first test window, after min-max scaling to a fixed range.
      </p>
    </div>
  )
}

export default SplitFigure

function Dimension({ className }: { className: string }) {
  return (
    <div className={cn('relative border-x border-ink', className)}>
      <div className="absolute inset-x-0 top-1/2 h-px bg-ink" />
    </div>
  )
}

function Enlarge({ from, to }: { from: number; to: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="my-1 block h-14 w-full"
      fill="var(--color-grid)"
    >
      <path d={`M${from} 0L0 100H100L${to} 0Z`} />
    </svg>
  )
}
