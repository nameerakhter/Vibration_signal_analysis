import { expect, test } from 'vite-plus/test'

import { BEARING, faultFrequencies } from '@/lib/bearing'

import { RADII, strikesBetween, strongestPeak, turnRates } from './kinematics'

const RPM = 1796
const BALL_PITCH = 360 / BEARING.balls

const poseAt = (seconds: number, rpm: number) => {
  const { shaft, cage, ballSpin } = turnRates(rpm)
  return {
    shaft: 360 * shaft * seconds,
    cage: 360 * cage * seconds,
    ballSpin: 360 * ballSpin * seconds,
  }
}

const distanceToMultiple = (value: number, step: number) =>
  Math.abs(value - Math.round(value / step) * step)

test('the balls touch both races and fit inside the rings', () => {
  expect(RADII.outerRace - RADII.innerRace).toBeCloseTo(2 * RADII.ball)
  expect(RADII.bore).toBeLessThan(RADII.innerRace)
  expect(RADII.outerRace).toBeLessThan(RADII.outside)
})

test('a ball rolls without slip on both races', () => {
  const { shaft, cage, ballSpin } = poseAt(0.01, RPM)
  expect(-ballSpin * RADII.ball).toBeCloseTo((shaft - cage) * RADII.innerRace, 6)
  expect(-ballSpin * RADII.ball).toBeCloseTo(cage * RADII.outerRace, 6)
})

test('at every predicted strike the drawn defect is in contact', () => {
  const f = faultFrequencies(RPM)
  for (const n of [1, 2, 7, 50]) {
    const outer = poseAt(n / f.outer, RPM)
    expect(distanceToMultiple(outer.cage, BALL_PITCH)).toBeCloseTo(0, 6)
    const inner = poseAt(n / f.inner, RPM)
    expect(distanceToMultiple(inner.shaft - inner.cage, BALL_PITCH)).toBeCloseTo(0, 6)
    const ball = poseAt(n / f.ball, RPM)
    expect(distanceToMultiple(ball.ballSpin, 180)).toBeCloseTo(0, 6)
  }
})

test('strikes extend from the anchor in both directions', () => {
  expect(strikesBetween(0, 1, 0.5, 4)).toEqual([0, 0.25, 0.5, 0.75, 1])
  expect(strikesBetween(0.1, 0.2, 0.5, 4)).toEqual([])
})

test('the strongest peak ignores sign and later samples', () => {
  expect(strongestPeak([0, 1, -3, 2, 9], 4, 2)).toBe(1)
})
