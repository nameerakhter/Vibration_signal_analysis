import { expect, test } from 'vite-plus/test'

import { faultFrequencies } from './bearing'

test('matches the defect frequency multipliers published by CWRU for the 6205', () => {
  const f = faultFrequencies(60)
  expect(f.inner).toBeCloseTo(5.4152, 3)
  expect(f.outer).toBeCloseTo(3.5848, 3)
  expect(f.cage).toBeCloseTo(0.39828, 4)
  expect(f.ball).toBeCloseTo(4.7135, 3)
})
