import type { PlotRange } from '@/components/signal-plot'
import { envelopePerPixel, formatTick, ticks } from '@/components/signal-plot/scale'

import type { SegmentSpectrum } from './analyze'
import { significant } from './format'

const COLUMNS = 480
const ROW =
  'grid grid-cols-[2.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 sm:grid-cols-[2.5rem_4.5rem_minmax(0,1fr)_5.5rem]'

type SegmentListProps = {
  segments: SegmentSpectrum[]
  xRange: PlotRange
  /** Top of every row, so that heights compare across rows. */
  top: number
  unit: string
  color: string
  onOpen: (segment: number) => void
}

export function SegmentList({ segments, xRange, top, unit, color, onOpen }: SegmentListProps) {
  const span = xRange[1] - xRange[0]
  const marks = ticks(xRange, 4).map((value) => ({
    value,
    left: `${((value - xRange[0]) / span) * 100}%`,
  }))
  return (
    <div>
      <div className={`${ROW} border-b border-ink pb-1 text-xs text-muted`}>
        <span>No.</span>
        <span className="hidden sm:block">Start, s</span>
        <span>
          Every row runs from 0 to {significant(top, 3)} {unit}
        </span>
        <span className="text-right">RMS, {unit}</span>
      </div>
      <ol>
        {segments.map((segment, index) => (
          <li key={segment.startTime}>
            <button
              type="button"
              aria-label={`Open segment ${index + 1}, starts at ${segment.startTime.toFixed(3)} s`}
              className={`${ROW} w-full border-b border-rule text-left hover:bg-grid`}
              onClick={() => onOpen(index + 1)}
            >
              <span className="figures text-xs">{index + 1}</span>
              <span className="figures hidden text-xs text-muted sm:block">
                {segment.startTime.toFixed(3)}
              </span>
              <span className="relative block h-11">
                {marks.map(({ value, left }) => (
                  <span key={value} className="absolute inset-y-0 w-px bg-grid" style={{ left }} />
                ))}
                <svg
                  aria-hidden="true"
                  className="absolute inset-0 size-full"
                  viewBox={`0 0 ${COLUMNS} 1`}
                  preserveAspectRatio="none"
                >
                  <path
                    d={tracePath(segment, xRange, top)}
                    fill="none"
                    stroke={color}
                    strokeWidth="1"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </span>
              <span className="figures text-right text-xs">{significant(segment.rms)}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className={`${ROW} text-xs text-muted`} aria-hidden="true">
        <span />
        <span className="hidden sm:block" />
        <span className="figures relative block h-6">
          {marks.map(({ value, left }) => (
            <span key={value} className="absolute top-1 -translate-x-1/2" style={{ left }}>
              {formatTick(value, span)}
            </span>
          ))}
        </span>
        <span className="pl-5">Hz</span>
      </div>
    </div>
  )
}

function tracePath({ amplitude, step }: SegmentSpectrum, xRange: PlotRange, top: number) {
  const first = Math.max(0, Math.floor(xRange[0] / step))
  const last = Math.min(amplitude.length, Math.ceil(xRange[1] / step) + 1)
  const scale = COLUMNS / (xRange[1] - xRange[0])
  const point = (index: number, value: number) =>
    `${((index * step - xRange[0]) * scale).toFixed(1)} ${(1 - value / top).toFixed(4)}`

  if (last - first <= COLUMNS) {
    return `M${Array.from(amplitude.subarray(first, last), (value, i) => point(first + i, value)).join('L')}`
  }
  const { low, high } = envelopePerPixel(amplitude, first, last, COLUMNS)
  const width = (last - first) / COLUMNS
  return `M${Array.from(high, (value, i) => {
    const index = first + i * width
    return `${point(index, low[i])}L${point(index, value)}`
  }).join('L')}`
}
