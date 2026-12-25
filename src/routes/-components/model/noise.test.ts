import { expect, test } from 'vite-plus/test'

import { addNoise } from './noise'

test('noise is repeatable and has the requested RMS', () => {
  const window = Float32Array.from({ length: 1024 }, (_, i) => 0.5 + Math.sin(i / 5))
  const noisy = addNoise(window, 0.5)
  const added = noisy.map((value, i) => value - window[i])
  const rms = Math.sqrt(added.reduce((sum, value) => sum + value ** 2, 0) / added.length)

  expect(noisy).toEqual(addNoise(window, 0.5))
  expect(rms / (0.5 * Math.SQRT1_2)).toBeCloseTo(1, 1)
  expect(addNoise(window, 0)).toBe(window)
})
