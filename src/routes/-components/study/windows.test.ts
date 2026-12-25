import { expect, test } from 'vite-plus/test'

import { SAMPLES, SPLIT, WINDOW, windowStarts } from './windows'

const train = windowStarts(0, SPLIT)
const testing = windowStarts(SPLIT, SAMPLES)

test('four classes give the 652 training and 276 test windows of the study', () => {
  expect(train.length * 4).toBe(652)
  expect(testing.length * 4).toBe(276)
})

test('no window crosses the split', () => {
  expect(Math.max(...train) + WINDOW).toBeLessThanOrEqual(SPLIT)
  expect(Math.min(...testing)).toBe(SPLIT)
  expect(Math.max(...testing) + WINDOW).toBeLessThanOrEqual(SAMPLES)
})
