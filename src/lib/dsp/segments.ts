import type { Samples } from './fft'

export type Segment = { start: number; samples: Samples }

/** N consecutive parts. The first parts take one extra sample each when N does not divide evenly. */
export function splitIntoSegments(x: Samples, count: number): Segment[] {
  const length = Math.floor(x.length / count)
  const extra = x.length % count
  return Array.from({ length: count }, (_, i) => {
    const start = i * length + Math.min(i, extra)
    return { start, samples: x.subarray(start, start + length + (i < extra ? 1 : 0)) }
  })
}
