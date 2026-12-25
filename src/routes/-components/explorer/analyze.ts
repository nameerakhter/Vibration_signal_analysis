import { envelope } from '@/lib/dsp/envelope'
import type { Samples } from '@/lib/dsp/fft'
import { splitIntoSegments } from '@/lib/dsp/segments'
import { spectrogram, type Spectrogram } from '@/lib/dsp/spectrogram'
import { amplitudeSpectrum, largestPeak, type Spectrum } from '@/lib/dsp/spectrum'
import { normalize, statistics, type Statistics } from '@/lib/dsp/statistics'

import type { Search } from './search'

export type AnalysisRequest = Pick<Search, 'view' | 'scale' | 'win' | 'lo' | 'hi' | 'segments'> & {
  samples: Samples
  fs: number
  /** Time of the first sample in the recording, in seconds. */
  startTime: number
}

export type SegmentSpectrum = Spectrum & { startTime: number; rms: number }

export type Plot =
  | { view: 'time'; y: Samples; start: number; step: number }
  | { view: 'spectrum'; spectrum: Spectrum }
  | { view: 'envelope'; spectrum: Spectrum; band: [number, number] }
  | { view: 'spectrogram'; spectrogram: Spectrogram; start: number }
  | { view: 'segments'; segments: SegmentSpectrum[] }

export type Analysis = {
  plot: Plot
  /** Always from the signal in its own unit, whatever scale the plot uses. */
  statistics: Statistics
  duration: number
  dominant?: { frequency: number; amplitude: number }
  milliseconds: number
}

export function analyze(request: AnalysisRequest): Analysis {
  const began = performance.now()
  const { samples, fs, win } = request
  const rawSpectrum = amplitudeSpectrum(samples, fs, win)
  return {
    plot: plotFor(request, rawSpectrum),
    statistics: statistics(samples),
    duration: samples.length / fs,
    dominant: largestPeak(rawSpectrum),
    milliseconds: performance.now() - began,
  }
}

function plotFor(request: AnalysisRequest, rawSpectrum: Spectrum): Plot {
  const { view, samples, fs, win, scale, lo, hi, startTime } = request
  const signal = scale === 'normalized' ? normalize(samples) : samples
  switch (view) {
    case 'time':
      return { view, y: signal, start: startTime, step: 1 / fs }
    case 'spectrum':
      return {
        view,
        spectrum: scale === 'raw' ? rawSpectrum : amplitudeSpectrum(signal, fs, win),
      }
    case 'envelope': {
      const band: [number, number] = [lo, hi]
      return { view, band, spectrum: amplitudeSpectrum(envelope(signal, fs, band), fs, win) }
    }
    case 'spectrogram':
      return { view, spectrogram: spectrogram(signal, fs), start: startTime }
    case 'segments':
      return {
        view,
        segments: splitIntoSegments(signal, segmentCount(request)).map((segment) => ({
          ...amplitudeSpectrum(segment.samples, fs, win),
          startTime: startTime + segment.start / fs,
          rms: statistics(segment.samples).rms,
        })),
      }
  }
}

/** A segment keeps at least 16 samples. */
function segmentCount({ segments, samples }: AnalysisRequest) {
  return Math.min(segments, Math.max(1, Math.floor(samples.length / 16)))
}
