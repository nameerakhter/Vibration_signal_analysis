import type { Samples } from './fft'
import { amplitudeSpectrum } from './spectrum'

export type Spectrogram = {
  /** Amplitude in dB re 1 signal unit, frame by frame: levels[frame * bins + bin]. */
  levels: Float32Array
  frames: number
  bins: number
  /** Seconds between frames and Hz between bins. */
  timeStep: number
  frequencyStep: number
  windowSize: number
}

const FLOOR = 1e-9

/** Hann window with 50 % overlap. Short signals get a shorter window. */
export function spectrogram(x: Samples, fs: number): Spectrogram {
  const windowSize = Math.max(32, Math.min(1024, 2 ** Math.floor(Math.log2(x.length / 8))))
  const hop = windowSize / 2
  const frames = Math.floor((x.length - windowSize) / hop) + 1
  const bins = windowSize / 2 + 1
  const levels = new Float32Array(frames * bins)
  for (let frame = 0; frame < frames; frame++) {
    const part = x.subarray(frame * hop, frame * hop + windowSize)
    const { amplitude } = amplitudeSpectrum(part, fs, 'hann')
    for (let bin = 0; bin < bins; bin++) {
      levels[frame * bins + bin] = 20 * Math.log10(Math.max(amplitude[bin], FLOOR))
    }
  }
  return { levels, frames, bins, timeStep: hop / fs, frequencyStep: fs / windowSize, windowSize }
}
