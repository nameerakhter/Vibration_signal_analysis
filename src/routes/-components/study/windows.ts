export const SAMPLES = 120_000
/** 70% of the recording. Everything before this sample trains, everything after it tests. */
export const SPLIT = 84_000
export const WINDOW = 1024
export const STRIDE = 512

/** Start of every full window that fits between the two samples. */
export function windowStarts(from: number, to: number): number[] {
  const count = Math.max(0, Math.floor((to - from - WINDOW) / STRIDE) + 1)
  return Array.from({ length: count }, (_, i) => from + i * STRIDE)
}
