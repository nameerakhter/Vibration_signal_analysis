import { expect, test } from 'vite-plus/test'

import type { SignalFile } from '@/lib/mat/signal-file'

import { likelySamplingRate, selectedRange } from './source'

test('the range stays inside a signal that is shorter than the other one', () => {
  expect(selectedRange(60_985, { start: 0, count: 120_000 })).toEqual({ start: 0, count: 60_985 })
  expect(selectedRange(60_985, { start: 50_000, count: 12_000 })).toEqual({
    start: 50_000,
    count: 10_985,
  })
  expect(selectedRange(60_985, { start: 80_000, count: 12_000 })).toEqual({
    start: 48_985,
    count: 12_000,
  })
})

test('48 kHz is suggested only for files with nothing but CWRU normal recordings', () => {
  expect(likelySamplingRate(file('X098_DE_time', 'X099_DE_time'), 12_000)).toBe(48_000)
  expect(likelySamplingRate(file('X099_DE_time', 'X130_DE_time'), 48_000)).toBe(12_000)
  expect(likelySamplingRate(file('Column 1'), 48_000)).toBe(48_000)
})

function file(...names: string[]): SignalFile {
  const channels = names.map((name) => ({
    name,
    position: 'Drive end',
    dimensions: [0, 1],
    samples: new Float64Array(),
  }))
  return { name: 'test.mat', channels, defaultChannel: names[0] }
}
