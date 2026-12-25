import { BEARING, CONDITIONS, type Condition } from '@/lib/bearing'
import { cn } from '@/lib/utils'

import { RADII, SLOWDOWN, START_ANGLE, strikeRate, turnRates } from './kinematics'

type BearingDrawingProps = {
  condition: Condition
  rpm: number
  running: boolean
  /** Receives the shaft, whose animation is the clock of the whole figure. */
  turning: React.RefObject<HTMLDivElement | null>
}

const HALF = 1040
const CAGE_HALF_WIDTH = 34
const CAGE_EDGE = RADII.pitch + CAGE_HALF_WIDTH
const BALL_ANGLES = Array.from({ length: BEARING.balls }, (_, i) => (i * 360) / BEARING.balls)
const CAGE_HALF_ANGLE = 180 / BEARING.balls
const BALL_HALF_ANGLE = (Math.asin(RADII.ball / RADII.pitch) * 180) / Math.PI

/**
 * Units are thousandths of an inch, so every length below is a real one.
 * Each moving part is its own layer with a CSS animation, so the browser turns it on the GPU
 * and scrolling never waits for a repaint.
 */
function BearingDrawing({ condition, rpm, running, turning }: BearingDrawingProps) {
  const rates = turnRates(rpm)
  const race = (part: Condition) =>
    part === condition && { stroke: CONDITIONS[condition].color, strokeWidth: 3 }
  const defect = (part: DefectPart) => (
    <Defect part={part} rate={strikeRate(part, rpm)} visible={part === condition} />
  )

  return (
    <div
      role="img"
      aria-label={`Section through the ${BEARING.name} bearing with ${BEARING.balls} balls. ${DEFECT_PLACE[condition]}`}
      className={cn('relative size-full', !running && '**:[animation-play-state:paused]')}
    >
      <Disc radius={HALF}>
        <Lines radius={HALF}>
          <path d={OUTER_HATCH} transform="rotate(45)" strokeWidth={1} opacity={0.55} />
          <circle r={RADII.outside} />
          <circle r={RADII.outerRace} {...race('outer')} />
          <circle
            r={RADII.pitch}
            stroke="var(--color-muted)"
            strokeWidth={1}
            strokeDasharray="14 4 3 4"
          />
        </Lines>
      </Disc>

      <Disc radius={RADII.innerRace}>
        <div ref={turning} className={TURNING} style={turn(rates.shaft)}>
          <Lines radius={RADII.innerRace}>
            <path d={INNER_HATCH} transform="rotate(-45)" strokeWidth={1} opacity={0.55} />
            <circle r={RADII.bore} />
            <circle r={RADII.innerRace} {...race('inner')} />
          </Lines>
          {defect('inner')}
        </div>
      </Disc>

      <Disc radius={CAGE_EDGE}>
        <div className={TURNING} style={turn(rates.cage)}>
          <Lines radius={CAGE_EDGE}>
            {BALL_ANGLES.map((angle) => (
              <path
                key={angle}
                d={CAGE_WEB}
                transform={`rotate(${angle})`}
                fill="var(--color-rule)"
                strokeWidth={1}
              />
            ))}
          </Lines>
          {BALL_ANGLES.map((angle, index) => (
            <div key={angle} className="absolute inset-0" style={{ rotate: `${angle}deg` }}>
              <Disc radius={RADII.ball} within={CAGE_EDGE} below={RADII.pitch}>
                <div className={TURNING} style={turn(rates.ballSpin)}>
                  <Lines radius={RADII.ball}>
                    <circle
                      r={RADII.ball}
                      fill="var(--color-sheet)"
                      {...(index === 0 && race('ball'))}
                    />
                    <path
                      d={`M0 ${-RADII.ball}V${RADII.ball}M-22 0H22`}
                      stroke="var(--color-muted)"
                      strokeWidth={1}
                    />
                  </Lines>
                  {index === 0 && defect('ball')}
                </div>
              </Disc>
            </div>
          ))}
        </div>
      </Disc>

      <Disc radius={RADII.outerRace}>{defect('outer')}</Disc>
    </div>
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

const CAGE_WEB = webPath(RADII.pitch - CAGE_HALF_WIDTH, CAGE_EDGE)

const TURNING = 'absolute inset-0 animate-[turn_linear_infinite]'

/** The style of a part that turns `rate` times per machine second. */
function turn(rate: number): React.CSSProperties {
  return {
    animationDuration: `${SLOWDOWN / Math.abs(rate)}s`,
    animationDirection: rate < 0 ? 'reverse' : 'normal',
  }
}

type DiscProps = React.PropsWithChildren<{
  radius: number
  /** Radius of the parent disc. */
  within?: number
  /** Distance from the parent's centre to this one, towards 6 o'clock. */
  below?: number
}>

/** A square around a circle of the drawing, so that its children turn about the right centre. */
function Disc({ radius, within = HALF, below = 0, children }: DiscProps) {
  const percent = (units: number) => `${(units / (2 * within)) * 100}%`
  return (
    <div
      className="absolute"
      style={{
        width: percent(2 * radius),
        height: percent(2 * radius),
        left: percent(within - radius),
        top: percent(within - radius + below),
      }}
    >
      {children}
    </div>
  )
}

function Lines({ radius, children }: React.PropsWithChildren<{ radius: number }>) {
  return (
    <svg
      aria-hidden
      viewBox={`${-radius} ${-radius} ${2 * radius} ${2 * radius}`}
      className="absolute inset-0 size-full overflow-visible [&_*]:[vector-effect:non-scaling-stroke]"
      fill="none"
      stroke="var(--color-ink)"
      strokeWidth={1.5}
    >
      {children}
    </svg>
  )
}

type DefectPart = Exclude<Condition, 'normal'>
type DefectProps = { part: DefectPart; rate: number | null; visible: boolean }

const DEFECT_WIDTH = 7
const DEFECT_DEPTH = 11
const RING = 52
const STRIKE_RING = 122

/** `into` 1 cuts away from the centre of the part, -1 cuts towards it. */
const DEFECT_SURFACE = {
  outer: { surface: RADII.outerRace, into: 1 },
  inner: { surface: RADII.innerRace, into: -1 },
  ball: { surface: RADII.ball, into: -1 },
}

/**
 * Always mounted, so that its strikes keep time with the turning parts. Hidden with opacity,
 * because browsers run animations inside `visibility: hidden` on the main thread.
 */
function Defect({ part, rate, visible }: DefectProps) {
  const { surface, into } = DEFECT_SURFACE[part]
  const { color } = CONDITIONS[part]
  return (
    <div className={cn('absolute inset-0', !visible && 'opacity-0')}>
      <Disc radius={STRIKE_RING} within={surface} below={surface}>
        <Lines radius={STRIKE_RING}>
          <rect
            x={-DEFECT_WIDTH / 2}
            y={into === 1 ? 0 : -DEFECT_DEPTH}
            width={DEFECT_WIDTH}
            height={DEFECT_DEPTH}
            fill={color}
            stroke="none"
          />
          <circle r={RING} stroke={color} strokeWidth={2} />
        </Lines>
        {rate && (
          <div
            className="absolute inset-0 animate-[strike_linear_infinite]"
            style={{ animationDuration: `${SLOWDOWN / rate}s` }}
          >
            <Lines radius={STRIKE_RING}>
              <circle r={STRIKE_RING} stroke={color} strokeWidth={2} />
            </Lines>
          </div>
        )}
      </Disc>
    </div>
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
