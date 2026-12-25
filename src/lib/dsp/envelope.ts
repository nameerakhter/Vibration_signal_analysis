import { inverseFft, nextPowerOfTwo, realFft, type Samples } from './fft'

/**
 * Magnitude of the analytic signal in the band: ideal band-pass and Hilbert transform in one step.
 * The filter pads the signal with zeros to a power of two. The result has the original length.
 */
export function envelope(x: Samples, fs: number, [low, high]: [number, number]): Float64Array {
  const size = nextPowerOfTwo(x.length)
  const padded = new Float64Array(size)
  padded.set(x)
  const spectrum = realFft(padded)

  const analytic = { re: new Float64Array(size), im: new Float64Array(size) }
  const first = Math.max(1, Math.ceil((low * size) / fs))
  const last = Math.min(size / 2 - 1, Math.floor((high * size) / fs))
  for (let k = first; k <= last; k++) {
    analytic.re[k] = 2 * spectrum.re[k]
    analytic.im[k] = 2 * spectrum.im[k]
  }
  inverseFft(analytic)

  const result = new Float64Array(x.length)
  for (let i = 0; i < result.length; i++) result[i] = Math.hypot(analytic.re[i], analytic.im[i])
  return result
}
