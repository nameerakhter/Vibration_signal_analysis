import { extent, formatTick, ticks, type PlotRange } from '@/components/signal-plot/scale'
import { CONDITIONS } from '@/lib/bearing'
import type { TestWindow } from '@/lib/model/data'

import { ClassName, ClassShape } from './class-mark'

type PcaScatterProps = {
  windows: TestWindow[]
  current: [number, number]
  /** Share of the variance on PC1 and PC2. */
  explainedVariance: number[]
  load: number
}

const LEGEND = ['normal', 'ball', 'inner', 'outer'] as const

function PcaScatter({ windows, current, explainedVariance, load }: PcaScatterProps) {
  const xRange = paddedRange([...windows.map((item) => item.pc1), current[0]])
  const yRange = paddedRange([...windows.map((item) => item.pc2), current[1]])
  const x = (value: number) => `${share(value, xRange) * 100}%`
  const y = (value: number) => `${(1 - share(value, yRange)) * 100}%`
  const [pc1, pc2] = explainedVariance.map((value) => (value * 100).toFixed(1))

  return (
    <section className="min-w-0">
      <h2 className="font-wide text-2xl">Position among the test windows</h2>
      <p className="mt-2 max-w-prose text-muted">
        All {windows.length} test windows at {load} hp on the first two components. They hold {pc1}{' '}
        % and {pc2} % of the training variance. The circled cross is the window above.
      </p>
      <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {LEGEND.map((condition) => (
          <li key={condition}>
            <ClassName condition={condition} />
          </li>
        ))}
      </ul>
      <div className="mt-6 pr-3 pb-11 pl-14">
        <svg
          role="img"
          aria-label={`Scatter plot of PC1 and PC2 for ${windows.length} test windows. The current window is at ${current[0].toFixed(4)}, ${current[1].toFixed(4)}.`}
          className="figures block h-72 w-full overflow-visible text-xs"
        >
          {ticks(xRange, 4).map((tick) => (
            <g key={tick}>
              <line x1={x(tick)} x2={x(tick)} y2="100%" stroke="var(--color-grid)" />
              <svg x={x(tick)} y="100%" className="overflow-visible">
                <text y={17} textAnchor="middle" fill="var(--color-muted)">
                  {formatTick(tick, xRange[1] - xRange[0])}
                </text>
              </svg>
            </g>
          ))}
          {ticks(yRange, 5).map((tick) => (
            <g key={tick}>
              <line y1={y(tick)} y2={y(tick)} x2="100%" stroke="var(--color-grid)" />
              <text x={-8} y={y(tick)} dy={4} textAnchor="end" fill="var(--color-muted)">
                {formatTick(tick, yRange[1] - yRange[0])}
              </text>
            </g>
          ))}
          <svg x="100%" y="100%" className="overflow-visible">
            <text y={36} textAnchor="end" fill="var(--color-muted)">
              PC1
            </text>
          </svg>
          <text x={-8} y={-10} textAnchor="end" fill="var(--color-muted)">
            PC2
          </text>
          {windows.map((item) => (
            <svg
              key={`${item.condition}-${item.start}`}
              x={x(item.pc1)}
              y={y(item.pc2)}
              className="overflow-visible"
            >
              <title>
                {CONDITIONS[item.condition].label}, sample {item.start}, predicted{' '}
                {CONDITIONS[item.predicted].label}
              </title>
              <ClassShape condition={item.condition} />
            </svg>
          ))}
          <svg x={x(current[0])} y={y(current[1])} className="pointer-events-none overflow-visible">
            <circle r={11} fill="none" stroke="var(--color-paper)" strokeWidth={5} />
            <circle r={11} fill="none" stroke="var(--color-ink)" strokeWidth={2} />
            <path d="M-17 0H-6M6 0H17M0-17V-6M0 6V17" stroke="var(--color-ink)" strokeWidth={2} />
          </svg>
        </svg>
      </div>
    </section>
  )
}

export default PcaScatter

function paddedRange(values: number[]): PlotRange {
  const [min, max] = extent(values)
  const pad = (max - min) * 0.05
  return [min - pad, max + pad]
}

function share(value: number, [min, max]: PlotRange) {
  return (value - min) / (max - min)
}
