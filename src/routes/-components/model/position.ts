import type { TestWindow } from '@/lib/model/data'

export const SCRUB_STEP = 64

/** starts holds the first sample of every test window of one recording, in order. */
export function describePosition(start: number, starts: number[]) {
  const reached = starts.findLastIndex((item) => item <= start)
  if (starts[reached] === start) return `Test window ${reached + 1} of ${starts.length}`
  return `Between test windows ${reached + 1} and ${reached + 2}`
}

/** Keeps the distance from the start of the held-out part when the recording changes. */
export function placeWindow(offset: number, windows: TestWindow[]) {
  const starts = windows.map((item) => item.start)
  return { starts, start: Math.min(starts[0] + offset, starts[starts.length - 1]) }
}
