export type PlotRange = [min: number, max: number]

/** Round tick positions (1, 2, 5 x 10^n) that fall inside the range. */
export function ticks([min, max]: PlotRange, target: number): number[] {
  const span = max - min
  if (!(span > 0)) return [min]
  const rough = span / Math.max(target, 1)
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * power).find((candidate) => candidate >= rough) ?? power
  const first = Math.ceil(min / step - 1e-9)
  const last = Math.floor(max / step + 1e-9)
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toPrecision(12)),
  )
}

export function formatTick(value: number, span: number): string {
  if (value === 0) return '0'
  const decimals = Math.max(0, Math.min(5, 2 - Math.floor(Math.log10(span))))
  return value.toLocaleString('en', { maximumFractionDigits: decimals })
}

/** Min and max of y per pixel column, so impulses survive at any zoom level. */
export function envelopePerPixel(
  y: ArrayLike<number>,
  start: number,
  end: number,
  columns: number,
) {
  const low = new Float32Array(columns).fill(Infinity)
  const high = new Float32Array(columns).fill(-Infinity)
  const count = end - start
  for (let i = start; i < end; i++) {
    const column = Math.min(columns - 1, Math.floor(((i - start) / count) * columns))
    if (y[i] < low[column]) low[column] = y[i]
    if (y[i] > high[column]) high[column] = y[i]
  }
  return { low, high }
}

export function extent(y: ArrayLike<number>, start = 0, end = y.length): PlotRange {
  let min = Infinity
  let max = -Infinity
  for (let i = start; i < end; i++) {
    if (y[i] < min) min = y[i]
    if (y[i] > max) max = y[i]
  }
  return min <= max ? [min, max] : [0, 1]
}
