import { envelopePerPixel } from '@/components/signal-plot/scale'
import { cn } from '@/lib/utils'

type TraceProps = {
  signal: Float32Array
  from: number
  to: number
  /** Value at the top and bottom edge. */
  low: number
  high: number
  className?: string
}

const COLUMNS = 1200

/** A bare trace without axes, stretched to its box. */
function Trace({ signal, from, to, low, high, className }: TraceProps) {
  const y = (value: number) => (100 * (high - value)) / (high - low)
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${COLUMNS} 100`}
      preserveAspectRatio="none"
      className={cn('block size-full', className)}
      fill="none"
      stroke="currentColor"
    >
      <path d={tracePath(signal, from, to, y)} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

export default Trace

function tracePath(signal: Float32Array, from: number, to: number, y: (value: number) => number) {
  const count = to - from
  const points: string[] = []
  if (count <= COLUMNS * 4) {
    for (let i = 0; i < count; i++) {
      points.push(`${((i / count) * COLUMNS).toFixed(1)} ${y(signal[from + i]).toFixed(1)}`)
    }
  } else {
    const { low, high } = envelopePerPixel(signal, from, to, COLUMNS)
    for (let i = 0; i < COLUMNS; i++) {
      points.push(`${i} ${y(low[i]).toFixed(1)}`, `${i} ${y(high[i]).toFixed(1)}`)
    }
  }
  return `M${points.join('L')}`
}
