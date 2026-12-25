import { readFileSync } from 'node:fs'

import { describe, expect, test } from 'vite-plus/test'

import { faultFrequencies } from '../bearing'
import { envelope } from './envelope'
import { fft, inverseFft, realFft } from './fft'
import { splitIntoSegments } from './segments'
import { spectrogram } from './spectrogram'
import { amplitudeSpectrum, largestPeak } from './spectrum'
import { normalize, statistics } from './statistics'

const FS = 12_000

describe('fft', () => {
  test.each([1, 2, 3, 5, 8, 12, 97, 100, 128])('length %i equals the DFT definition', (n) => {
    const x = Float64Array.from({ length: n }, (_, i) => Math.sin(i * i) + 0.3)
    const { re, im } = realFft(x)
    expect(re.length).toBe(Math.floor(n / 2) + 1)
    for (let k = 0; k < re.length; k++) {
      let sumRe = 0
      let sumIm = 0
      for (let i = 0; i < n; i++) {
        sumRe += x[i] * Math.cos((2 * Math.PI * i * k) / n)
        sumIm -= x[i] * Math.sin((2 * Math.PI * i * k) / n)
      }
      expect(re[k]).toBeCloseTo(sumRe, 9)
      expect(im[k]).toBeCloseTo(sumIm, 9)
    }
  })

  test.each([1000, 1024, 120_000, 121_265])('length %i satisfies Parseval', (n) => {
    const x = Float64Array.from({ length: n }, (_, i) => Math.sin(i * i))
    const z = { re: x.slice(), im: new Float64Array(n) }
    fft(z)
    const time = x.reduce((sum, value) => sum + value ** 2, 0)
    const frequency = z.re.reduce((sum, value, i) => sum + value ** 2 + z.im[i] ** 2, 0) / n
    expect(frequency / time).toBeCloseTo(1, 10)
    inverseFft(z)
    expect(z.re[17]).toBeCloseTo(x[17], 9)
  })
})

describe('amplitude spectrum', () => {
  test.each(['hann', 'none'] as const)('window %s: a sine of 2.5 g reads 2.5 g', (window) => {
    const peak = largestPeak(amplitudeSpectrum(sine(2.5, 1500, 9000, 4), FS, window))
    expect(peak?.frequency).toBeCloseTo(1500, 9)
    expect(peak?.amplitude).toBeCloseTo(2.5, 9)
  })

  test('the Nyquist line is not doubled', () => {
    const x = Float64Array.from({ length: 1000 }, (_, i) => (i % 2 ? -3 : 3))
    expect(amplitudeSpectrum(x, FS, 'none').amplitude[500]).toBeCloseTo(3, 9)
  })
})

describe('statistics', () => {
  test('sine: RMS A/√2, crest √2, kurtosis 1.5, offset ignored', () => {
    const result = statistics(sine(2, 100, 12_000, 7))
    expect(result.mean).toBeCloseTo(7, 9)
    expect(result.rms).toBeCloseTo(Math.SQRT2, 9)
    expect(result.crest).toBeCloseTo(Math.SQRT2, 6)
    expect(result.kurtosis).toBeCloseTo(1.5, 9)
  })

  test('kurtosis of 1..5 is 1.7', () => {
    expect(statistics(Float64Array.of(1, 2, 3, 4, 5)).kurtosis).toBeCloseTo(1.7, 12)
  })

  test('normalize scales to a span of 2 with zero mean', () => {
    expect([...normalize(Float64Array.of(0, 1, 5))]).toEqual([-0.8, -0.4, 1.2].map(near))
    expect([...normalize(Float64Array.of(3, 3))]).toEqual([0, 0])
  })
})

describe('envelope', () => {
  test('recovers the modulation of an amplitude-modulated carrier', () => {
    const x = Float64Array.from({ length: 12_000 }, (_, i) => {
      const t = i / FS
      return (1 + 0.5 * Math.cos(2 * Math.PI * 100 * t)) * Math.sin(2 * Math.PI * 3000 * t)
    })
    const result = largestPeak(amplitudeSpectrum(envelope(x, FS, [2000, 4000]), FS, 'hann'))
    expect(result?.frequency).toBeCloseTo(100, 6)
    expect(result?.amplitude).toBeCloseTo(0.5, 2)
  })

  test('the outer race recording peaks at BPFO, the normal one does not', () => {
    const bpfo = faultFrequencies(1796).outer
    const outer = envelopePeak('outer-0')
    expect(Math.abs(outer.frequency - bpfo) / bpfo).toBeLessThan(0.01)
    const normal = envelopePeak('normal-0', 48_000)
    expect(Math.abs(normal.frequency - bpfo) / bpfo).toBeGreaterThan(0.02)
  })
})

test.each(['normal-0', 'normal-1', 'normal-2', 'normal-3'])(
  '%s was sampled at 48 kHz: its mains line is at 360 Hz',
  (id) => {
    const spectrum = amplitudeSpectrum(recording(id), 48_000, 'hann')
    expect(largestPeak(spectrum, 340, 380)?.frequency).toBeCloseTo(360, 0)
  },
)

test('segments cover the signal without gaps', () => {
  const parts = splitIntoSegments(
    Float64Array.from({ length: 11 }, (_, i) => i),
    3,
  )
  expect(parts.map((part) => [part.start, part.samples.length])).toEqual([
    [0, 4],
    [4, 4],
    [8, 3],
  ])
  expect(parts[2].samples[0]).toBe(8)
})

test('spectrogram level of a 1 g sine is 0 dB in its bin', () => {
  const result = spectrogram(sine(1, 1500, 12_000), FS)
  const bin = 1500 / result.frequencyStep
  expect(result.levels[5 * result.bins + bin]).toBeCloseTo(0, 4)
})

function sine(amplitude: number, frequency: number, length: number, offset = 0) {
  return Float64Array.from(
    { length },
    (_, i) => offset + amplitude * Math.sin((2 * Math.PI * frequency * i) / FS),
  )
}

function near(value: number): unknown {
  return expect.closeTo(value, 9)
}

function envelopePeak(id: string, fs = FS) {
  const spectrum = amplitudeSpectrum(envelope(recording(id), fs, [2000, 5000]), fs, 'hann')
  const peak = largestPeak(spectrum, 5, 500)
  if (!peak) throw new Error('no peak')
  return peak
}

function recording(id: string) {
  const file = readFileSync(`public/data/recordings/${id}.f32`)
  return new Float32Array(new Uint8Array(file).buffer)
}
