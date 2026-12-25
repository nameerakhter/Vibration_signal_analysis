/** The last 30 percent of each recording, which the pipeline keeps out of training. */
export const HELD_OUT = { start: 84_000, end: 120_000 }
const TEST_STRIDE = 512
export const SCRUB_STEP = 64
const TEST_WINDOWS = 69
export const LAST_START = HELD_OUT.start + (TEST_WINDOWS - 1) * TEST_STRIDE

export function describePosition(start: number) {
  const index = (start - HELD_OUT.start) / TEST_STRIDE
  if (Number.isInteger(index)) return `Test window ${index + 1} of ${TEST_WINDOWS}`
  return `Between test windows ${Math.floor(index) + 1} and ${Math.ceil(index) + 1}`
}
