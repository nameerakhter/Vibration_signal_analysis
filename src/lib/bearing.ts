/** SKF 6205-2RS JEM, the drive-end bearing on the CWRU rig. Dimensions in inches. */
export const BEARING = {
  name: 'SKF 6205-2RS JEM',
  insideDiameter: 0.9843,
  outsideDiameter: 2.0472,
  ballDiameter: 0.3126,
  pitchDiameter: 1.537,
  balls: 9,
}

export const SAMPLING_RATE = 12_000

export type Condition = 'normal' | 'ball' | 'inner' | 'outer'

export const CONDITIONS: Record<Condition, { label: string; short: string; color: string }> = {
  normal: { label: 'Normal', short: 'N', color: 'var(--color-normal)' },
  ball: { label: 'Ball fault', short: 'B', color: 'var(--color-ball)' },
  inner: { label: 'Inner race fault', short: 'IR', color: 'var(--color-inner)' },
  outer: { label: 'Outer race fault', short: 'OR', color: 'var(--color-outer)' },
}

export type FaultFrequencies = {
  shaft: number
  cage: number
  /** 2x ball spin: a ball defect strikes both races once per spin */
  ball: number
  outer: number
  inner: number
}

/** Characteristic defect frequencies in Hz, for zero contact angle and no slip. */
export function faultFrequencies(rpm: number): FaultFrequencies {
  const shaft = rpm / 60
  const ratio = BEARING.ballDiameter / BEARING.pitchDiameter
  return {
    shaft,
    cage: (shaft / 2) * (1 - ratio),
    ball: (shaft / ratio) * (1 - ratio ** 2),
    outer: (BEARING.balls / 2) * shaft * (1 - ratio),
    inner: (BEARING.balls / 2) * shaft * (1 + ratio),
  }
}
