import { expect, test } from 'vite-plus/test'

import { describePosition, placeWindow } from './position'

const windows = [42_689, 43_201, 43_713].map((start) => ({
  condition: 'normal' as const,
  predicted: 'normal' as const,
  load: 0,
  start,
  pc1: 0,
  pc2: 0,
}))

test('a position past the end of a shorter recording stops at its last test window', () => {
  expect(placeWindow(512, windows).start).toBe(43_201)
  expect(placeWindow(30_000, windows).start).toBe(43_713)
})

test('names the test window or the pair around it', () => {
  const { starts } = placeWindow(0, windows)
  expect(describePosition(43_713, starts)).toBe('Test window 3 of 3')
  expect(describePosition(42_753, starts)).toBe('Between test windows 1 and 2')
})
