import { BEARING, CONDITIONS, type Condition } from '@/lib/bearing'

import { type Pose, RADII, START_ANGLE } from './kinematics'

type BearingDrawingProps = {
  condition: Condition
  pose: Pose
  /** Strikes since the start. The fraction tells how long ago the last one was. */
  strikes: number | null
}

const HALF = 1040
const BALL_ANGLES = Array.from({ length: BEARING.balls }, (_, i) => (i * 360) / BEARING.balls)
const CAGE_HALF_ANGLE = 180 / BEARING.balls
const BALL_HALF_ANGLE = (Math.asin(RADII.ball / RADII.pitch) * 180) / Math.PI

/** Units are thousandths of an inch, so every length below is a real one. */
function BearingDrawing({ condition, pose, strikes }: BearingDrawingProps) {
  const color = CONDITIONS[condition].color
  const race = (part: Condition) => part === condition && { stroke: color, strokeWidth: 3 }

  return (
    <svg
      viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`}
      role="img"
      aria-label={`Section through the ${BEARING.name} bearing with ${BEARING.balls} balls. ${DEFECT_PLACE[condition]}`}
      className="size-full overflow-visible [&_circle]:[vector-effect:non-scaling-stroke] [&_line]:[vector-effect:non-scaling-stroke] [&_path]:[vector-effect:non-scaling-stroke]"
      fill="none"
      stroke="var(--color-ink)"
      strokeWidth={1.5}
    >
      <path d={OUTER_HATCH} transform="rotate(45)" strokeWidth={1} opacity={0.55} />
      <circle r={RADII.outside} />
      <circle r={RADII.outerRace} {...race('outer')} />

      <g transform={`rotate(${pose.shaft})`}>
        <path d={INNER_HATCH} transform="rotate(-45)" strokeWidth={1} opacity={0.55} />
        <circle r={RADII.bore} />
        <circle r={RADII.innerRace} {...race('inner')} />
        {condition === 'inner' && (
          <Defect surface={RADII.innerRace} into={-1} color={color} strikes={strikes} />
        )}
      </g>

      <circle
        r={RADII.pitch}
        stroke="var(--color-muted)"
        strokeWidth={1}
        strokeDasharray="14 4 3 4"
      />

      <g transform={`rotate(${pose.cage})`}>
        {BALL_ANGLES.map((angle, index) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path d={CAGE_WEB} fill="var(--color-rule)" strokeWidth={1} />
            <g transform={`translate(0 ${RADII.pitch}) rotate(${pose.ballSpin})`}>
              <circle r={RADII.ball} fill="var(--color-sheet)" {...(index === 0 && race('ball'))} />
              <line y1={-RADII.ball} y2={RADII.ball} stroke="var(--color-muted)" strokeWidth={1} />
              <line x1={-22} x2={22} stroke="var(--color-muted)" strokeWidth={1} />
              {condition === 'ball' && index === 0 && (
                <Defect surface={RADII.ball} into={-1} color={color} strikes={strikes} />
              )}
            </g>
          </g>
        ))}
      </g>

      {condition === 'outer' && (
        <Defect surface={RADII.outerRace} into={1} color={color} strikes={strikes} />
      )}
    </svg>
  )
}

export default BearingDrawing

const DEFECT_PLACE: Record<Condition, string> = {
  normal: 'No defect.',
  ball: 'The defect is on one ball and turns with it.',
  inner: 'The defect is on the inner race and turns with the shaft.',
  outer: "The defect is on the outer race at 6 o'clock and does not move.",
}

const HATCH_GAP = 26
const OUTER_HATCH = hatch(RADII.outerRace, RADII.outside)
const INNER_HATCH = hatch(RADII.bore, RADII.innerRace)

const CAGE_WEB = webPath(RADII.pitch - 34, RADII.pitch + 34)

type DefectProps = {
  /** Distance from the local origin to the damaged surface, towards 6 o'clock. */
  surface: number
  /** 1 cuts away from the origin, -1 cuts towards it. */
  into: 1 | -1
  color: string
  strikes: number | null
}

const DEFECT_WIDTH = 7
const DEFECT_DEPTH = 11

function Defect({ surface, into, color, strikes }: DefectProps) {
  const age = strikes === null ? 1 : strikes - Math.floor(strikes)
  return (
    <g transform={`translate(0 ${surface})`}>
      <rect
        x={-DEFECT_WIDTH / 2}
        y={into === 1 ? 0 : -DEFECT_DEPTH}
        width={DEFECT_WIDTH}
        height={DEFECT_DEPTH}
        fill={color}
        stroke="none"
      />
      <circle r={52} stroke={color} strokeWidth={2} />
      <circle r={52 + 70 * age} stroke={color} strokeWidth={2} opacity={(1 - age) ** 2} />
    </g>
  )
}

/** Parallel section lines, cut where they leave the ring. */
function hatch(inner: number, outer: number) {
  const lines: string[] = []
  for (let x = HATCH_GAP / 2 - outer; x < outer; x += HATCH_GAP) {
    const far = Math.sqrt(outer ** 2 - x ** 2)
    if (Math.abs(x) >= inner) {
      lines.push(`M${x} ${-far}V${far}`)
    } else {
      const near = Math.sqrt(inner ** 2 - x ** 2)
      lines.push(`M${x} ${-far}V${-near}M${x} ${near}V${far}`)
    }
  }
  return lines.join('')
}

/** The cage bar between one ball and the next. */
function webPath(inner: number, outer: number) {
  const from = START_ANGLE + BALL_HALF_ANGLE + 1.5
  const to = START_ANGLE + 2 * CAGE_HALF_ANGLE - BALL_HALF_ANGLE - 1.5
  const at = (r: number, degrees: number) => {
    const radians = (degrees * Math.PI) / 180
    return `${r * Math.cos(radians)} ${r * Math.sin(radians)}`
  }
  return `M${at(inner, from)}A${inner} ${inner} 0 0 1 ${at(inner, to)}L${at(outer, to)}A${outer} ${outer} 0 0 0 ${at(outer, from)}Z`
}
