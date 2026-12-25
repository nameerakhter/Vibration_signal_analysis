import { type Condition, CONDITIONS } from '@/lib/bearing'

const LINE_GAP = 3
const CLASSES: Condition[] = ['normal', 'ball', 'inner', 'outer']

const STAGES = [
  { name: 'Conv1D and max-pool', detail: '32 filters, kernel 3', lines: 32, length: 1 },
  { name: 'Conv1D and max-pool', detail: '64 filters, kernel 3', lines: 64, length: 0.7 },
  { name: 'Conv1D and max-pool', detail: '128 filters, kernel 3', lines: 128, length: 0.49 },
]

function NetworkFigure() {
  return (
    <ol className="mt-10 grid gap-y-8 md:grid-cols-[1.25fr_1fr_0.85fr_0.6fr_0.75fr_1fr] md:gap-x-6">
      {STAGES.map((stage) => (
        <Stage key={stage.detail} name={stage.name} detail={stage.detail}>
          <Lines count={stage.lines} length={stage.length} />
        </Stage>
      ))}
      <Stage name="Flatten" detail="One long vector">
        <div className="h-24 w-0.5 bg-ink md:h-full" />
      </Stage>
      <Stage name="PCA" detail="50 components">
        <Lines count={50} length={0.3} />
      </Stage>
      <Stage name="SVM" detail="RBF kernel, four classes">
        <ul className="space-y-2 text-sm">
          {CLASSES.map((condition) => (
            <li key={condition} className="flex items-center gap-2 whitespace-nowrap">
              <span className="size-2.5" style={{ background: CONDITIONS[condition].color }} />
              {CONDITIONS[condition].label}
            </li>
          ))}
        </ul>
      </Stage>
    </ol>
  )
}

export default NetworkFigure

type StageProps = React.PropsWithChildren<{ name: string; detail: string }>

function Stage({ name, detail, children }: StageProps) {
  return (
    <li className="grid grid-cols-2 items-center gap-x-5 md:block">
      <div className="flex items-center md:h-96">{children}</div>
      <p className="text-sm md:mt-3 md:border-t md:border-rule md:pt-3">
        <span className="block font-semibold">{name}</span>
        <span className="text-muted">{detail}</span>
      </p>
    </li>
  )
}

function Lines({ count, length }: { count: number; length: number }) {
  const height = count * LINE_GAP
  return (
    <svg
      aria-hidden
      viewBox={`0 0 100 ${height}`}
      preserveAspectRatio="none"
      style={{ height, width: `${length * 100}%` }}
      shapeRendering="crispEdges"
    >
      {Array.from({ length: count }, (_, i) => (
        <rect key={i} y={i * LINE_GAP} width={100} height={1} fill="var(--color-ink)" />
      ))}
    </svg>
  )
}
