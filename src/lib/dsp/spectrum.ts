import { realFft, type Samples } from './fft'
import { mean } from './statistics'

export type SpectrumWindow = 'hann' | 'none'
/** amplitude[i] belongs to the frequency i * step, in Hz. */
export type Spectrum = { amplitude: Float64Array; step: number }

/**
 * One-sided amplitude spectrum in the unit of the signal: a sine of amplitude A on a bin reads A.
 * The mean is removed before the window, so that it does not leak into the first bins.
 */
export function amplitudeSpectrum(x: Samples, fs: number, window: SpectrumWindow): Spectrum {
  const n = x.length
  const offset = mean(x)
  const windowed = new Float64Array(n)
  let gain = 0
  for (let i = 0; i < n; i++) {
    const w = window === 'hann' ? hann(i, n) : 1
    windowed[i] = (x[i] - offset) * w
    gain += w
  }
  const { re, im } = realFft(windowed)
  const amplitude = new Float64Array(re.length)
  for (let k = 0; k < amplitude.length; k++) {
    const oneSided = k === 0 || 2 * k === n ? 1 : 2
    amplitude[k] = (oneSided * Math.hypot(re[k], im[k])) / gain
  }
  return { amplitude, step: fs / n }
}

/** Largest line between two frequencies, without the zero-frequency bin. */
export function largestPeak({ amplitude, step }: Spectrum, from = 0, to = Infinity) {
  const first = Math.max(1, Math.ceil(from / step))
  const last = Math.min(amplitude.length - 1, Math.floor(to / step))
  if (first > last) return undefined
  let peak = first
  for (let k = first; k <= last; k++) if (amplitude[k] > amplitude[peak]) peak = k
  return { frequency: peak * step, amplitude: amplitude[peak] }
}

/** Periodic Hann window. */
export function hann(i: number, n: number) {
  return 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)
}
