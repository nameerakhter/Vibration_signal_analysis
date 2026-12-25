import { BEARING } from '@/lib/bearing'

import { RADII } from './kinematics'

const HALF = 1040
const percent = (units: number) => `${((units + HALF) / (2 * HALF)) * 100}%`

const onCircle = (radius: number, degrees: number) => ({
  x: radius * Math.cos((degrees * Math.PI) / 180),
  y: radius * Math.sin((degrees * Math.PI) / 180),
})

const LEADER_END = 735
const LEADERS = [
  { text: `⌀${BEARING.outsideDiameter} outside`, from: onCircle(RADII.outside, 45), y: 724 },
  { text: `⌀${BEARING.pitchDiameter} pitch`, from: onCircle(RADII.pitch, 52), y: 814 },
]

/** Dimensions in inches. The leaders need the empty corner, so they appear on wide screens only. */
function DimensionLabels() {
  return (
    <div className="figures text-xs">
      <svg
        aria-hidden
        viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`}
        className="absolute inset-0 size-full overflow-visible [&_*]:[vector-effect:non-scaling-stroke]"
        fill="none"
        stroke="var(--color-ink)"
      >
        <path
          className="hidden sm:block"
          d={`M${-RADII.bore} 0H${RADII.bore}M${-RADII.bore + 34} -12L${-RADII.bore} 0L${-RADII.bore + 34} 12M${RADII.bore - 34} -12L${RADII.bore} 0L${RADII.bore - 34} 12`}
        />
        <g className="hidden lg:block">
          {LEADERS.map(({ text, from, y }) => (
            <g key={text}>
              <path d={`M${from.x} ${from.y}L${LEADER_END - 8} ${y}H${LEADER_END}`} />
              <circle cx={from.x} cy={from.y} r={8} fill="var(--color-ink)" stroke="none" />
            </g>
          ))}
        </g>
      </svg>
      <p className="absolute hidden top-1/2 left-1/2 -translate-x-1/2 -translate-y-full pb-1 whitespace-nowrap sm:block">
        ⌀{BEARING.insideDiameter} bore
      </p>
      {LEADERS.map(({ text, y }) => (
        <p
          key={text}
          className="absolute hidden -translate-y-1/2 pl-1.5 whitespace-nowrap lg:block"
          style={{ left: percent(LEADER_END), top: percent(y) }}
        >
          {text}
        </p>
      ))}
      <p
        className="absolute hidden -translate-y-1/2 pl-1.5 whitespace-nowrap lg:block"
        style={{ left: percent(LEADER_END), top: percent(904) }}
      >
        {BEARING.balls} × ⌀{BEARING.ballDiameter} balls
      </p>
    </div>
  )
}

export default DimensionLabels
