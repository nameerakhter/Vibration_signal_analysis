import type { Samples } from './fft'

export type Statistics = {
  mean: number
  rms: number
  peak: number
  crest: number
  kurtosis: number
}

/** RMS, peak, crest factor and kurtosis of the signal about its mean. Gaussian kurtosis is 3. */
export function statistics(x: Samples): Statistics {
  const offset = mean(x)
  let second = 0
  let fourth = 0
  let peak = 0
  for (let i = 0; i < x.length; i++) {
    const value = x[i] - offset
    const square = value * value
    second += square
    fourth += square * square
    peak = Math.max(peak, Math.abs(value))
  }
  const variance = second / x.length
  const rms = Math.sqrt(variance)
  return {
    mean: offset,
    rms,
    peak,
    crest: peak / rms,
    kurtosis: fourth / x.length / variance ** 2,
  }
}

export function mean(x: Samples) {
  let sum = 0
  for (let i = 0; i < x.length; i++) sum += x[i]
  return sum / x.length
}

/** Min-max scaling to -1..1, then the mean is subtracted: the 2024 app did this to every signal. */
export function normalize(x: Samples): Float64Array {
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < x.length; i++) {
    min = Math.min(min, x[i])
    max = Math.max(max, x[i])
  }
  const scale = max > min ? 2 / (max - min) : 0
  const offset = mean(x)
  return Float64Array.from(x, (value) => (value - offset) * scale)
}
