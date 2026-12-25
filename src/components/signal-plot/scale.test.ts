import { expect, test } from 'vite-plus/test'

import { envelopePerPixel, extent, ticks } from './scale'

test('ticks land on round values inside the range', () => {
  expect(ticks([0, 6000], 6)).toEqual([0, 1000, 2000, 3000, 4000, 5000, 6000])
  expect(ticks([-0.33, 0.31], 4)).toEqual([-0.2, 0, 0.2])
})

test('a single-sample impulse survives decimation', () => {
  const y = new Float32Array(100_000)
  y[54_321] = 9
  expect(Math.max(...envelopePerPixel(y, 0, y.length, 300).high)).toBe(9)
})

test('extent covers only the requested slice', () => {
  expect(extent([9, 1, 2, -9], 1, 3)).toEqual([1, 2])
})
