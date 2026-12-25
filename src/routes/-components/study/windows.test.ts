import { readFileSync } from 'node:fs'

import { expect, test } from 'vite-plus/test'
import { z } from 'zod'

import { countWindows, splitAt, trainingRange, WINDOW, windowStarts } from './windows'

const recordings = z
  .array(z.object({ load: z.number(), samples: z.number() }))
  .parse(JSON.parse(readFileSync('public/data/recordings/index.json', 'utf8')))

test('window counts per motor load match the page', () => {
  const counts = [0, 1, 2, 3].map((load) =>
    countWindows(recordings.filter((recording) => recording.load === load)),
  )
  const full = { train: 652, test: 276 }
  expect(counts).toEqual([{ train: 571, test: 241 }, full, full, full])
})

test('no window crosses the split', () => {
  for (const { samples } of recordings) {
    const split = splitAt(samples)
    const testing = windowStarts(split, samples)
    expect(Math.max(...windowStarts(0, split)) + WINDOW).toBeLessThanOrEqual(split)
    expect(Math.min(...testing)).toBe(split)
    expect(Math.max(...testing) + WINDOW).toBeLessThanOrEqual(samples)
  }
})

test('the training range ignores test samples', () => {
  const signal = new Float32Array(4000)
  signal[5] = 2
  signal[WINDOW + 5] = -3
  signal[3500] = 99
  const { low, high } = trainingRange([signal])
  expect([low[5], high[5]]).toEqual([-3, 2])
  expect(Math.max(...high)).toBe(2)
})
