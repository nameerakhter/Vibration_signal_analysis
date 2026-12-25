import { BEARING, faultFrequencies, type Condition } from '@/lib/bearing'

/** Radii in thousandths of an inch, for a section through the ball centres. */
export const RADII = {
  bore: BEARING.insideDiameter * 500,
  innerRace: (BEARING.pitchDiameter - BEARING.ballDiameter) * 500,
  pitch: BEARING.pitchDiameter * 500,
  outerRace: (BEARING.pitchDiameter + BEARING.ballDiameter) * 500,
  outside: BEARING.outsideDiameter * 500,
  ball: BEARING.ballDiameter * 500,
}

/** The machine is drawn and charted this many times slower than it runs. */
export const SLOWDOWN = 200

/** The defect starts here, under the first ball. 90 degrees is 6 o'clock in SVG. */
export const START_ANGLE = 90

/** Turns per second, clockwise. Ball spin is relative to the cage. */
export function turnRates(rpm: number) {
  const frequencies = faultFrequencies(rpm)
  return { shaft: frequencies.shaft, cage: frequencies.cage, ballSpin: -frequencies.ball / 2 }
}

export function strikeRate(condition: Condition, rpm: number): number | null {
  return condition === 'normal' ? null : faultFrequencies(rpm)[condition]
}

/** Time of the largest peak in the first samples. The comb of predicted strikes starts from it. */
export function strongestPeak(signal: ArrayLike<number>, samples: number, samplingRate: number) {
  let peak = 0
  for (let i = 1; i < samples; i++) {
    if (Math.abs(signal[i]) > Math.abs(signal[peak])) peak = i
  }
  return peak / samplingRate
}

export function strikesBetween(from: number, to: number, anchor: number, rate: number): number[] {
  const first = Math.ceil((from - anchor) * rate)
  const last = Math.floor((to - anchor) * rate)
  return Array.from(
    { length: Math.max(0, last - first + 1) },
    (_, i) => anchor + (first + i) / rate,
  )
}
