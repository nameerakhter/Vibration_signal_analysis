export const WINDOW = 1024
export const STRIDE = 512

/** First test sample. The first 70% of a recording trains, the rest tests. */
export function splitAt(samples: number): number {
  return Math.floor((samples * 7) / 10)
}

/** Start of every full window that fits between the two samples. */
export function windowStarts(from: number, to: number): number[] {
  const count = Math.max(0, Math.floor((to - from - WINDOW) / STRIDE) + 1)
  return Array.from({ length: count }, (_, i) => from + i * STRIDE)
}

/** Training and test windows over several recordings. */
export function countWindows(recordings: { samples: number }[]) {
  let train = 0
  let test = 0
  for (const { samples } of recordings) {
    train += windowStarts(0, splitAt(samples)).length
    test += windowStarts(splitAt(samples), samples).length
  }
  return { train, test }
}

/** Lowest and highest value at each window position, over the training windows of all signals. */
export function trainingRange(signals: Float32Array[]) {
  const low = new Float32Array(WINDOW).fill(Infinity)
  const high = new Float32Array(WINDOW).fill(-Infinity)
  for (const signal of signals) {
    for (const start of windowStarts(0, splitAt(signal.length))) {
      for (let i = 0; i < WINDOW; i++) {
        const value = signal[start + i]
        if (value < low[i]) low[i] = value
        if (value > high[i]) high[i] = value
      }
    }
  }
  return { low, high }
}
