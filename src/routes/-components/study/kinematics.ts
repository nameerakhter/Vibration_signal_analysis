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

/** The defect starts here, under the first ball. 90 degrees is 6 o'clock in SVG. */
export const START_ANGLE = 90

export type Pose = {
  /** Degrees turned since the start, clockwise. Ball spin is relative to the cage. */
  shaft: number
  cage: number
  ballSpin: number
}

export function poseAt(seconds: number, rpm: number): Pose {
  const frequencies = faultFrequencies(rpm)
  return {
    shaft: 360 * frequencies.shaft * seconds,
    cage: 360 * frequencies.cage * seconds,
    ballSpin: -360 * (frequencies.ball / 2) * seconds,
  }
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
