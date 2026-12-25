import { PUBLISHED_RESULTS, type PublishedResult } from '@/lib/paper'

const MIN = 75
const TICKS = [75, 80, 85, 90, 95, 100]
const position = (value: number) => `${((value - MIN) / (100 - MIN)) * 100}%`

type Pair = { cnn: number; cnnPca: number }

const PANELS: { title: string; digits: number; read: (result: PublishedResult) => Pair }[] = [
  { title: 'Accuracy', digits: 2, read: (result) => result.accuracy },
  {
    title: 'Ball fault recall',
    digits: 0,
    read: ({ classes }) => ({
      cnn: classes.ball.cnn.recall,
      cnnPca: classes.ball.cnnPca.recall,
    }),
  },
  {
    title: 'Normal precision',
    digits: 0,
    read: ({ classes }) => ({
      cnn: classes.normal.cnn.precision,
      cnnPca: classes.normal.cnnPca.precision,
    }),
  },
]

function ResultsFigure() {
  return (
    <div>
      <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-full border-2 border-ink bg-paper" />
          CNN alone
        </span>
        <span className="flex items-center gap-2">
          <span className="size-3 rounded-full bg-trace" />
          CNN with PCA and SVM
        </span>
      </div>
      <div className="mt-8 grid gap-x-10 gap-y-12 lg:grid-cols-3">
        {PANELS.map(({ title, digits, read }) => (
          <div key={title}>
            <h3 className="text-lg">{title}</h3>
            <div className="mt-3 grid grid-cols-[3rem_1fr] pr-12">
              {PUBLISHED_RESULTS.map((result) => (
                <Row key={result.load} load={result.load} pair={read(result)} digits={digits} />
              ))}
              <div className="figures relative col-start-2 h-6 border-t border-ink text-xs text-muted">
                {TICKS.map((tick) => (
                  <span
                    key={tick}
                    className="absolute top-1.5 -translate-x-1/2"
                    style={{ left: position(tick) }}
                  >
                    {tick}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ResultsFigure

function Row({ load, pair, digits }: { load: number; pair: Pair; digits: number }) {
  return (
    <>
      <span className="figures self-center text-sm">{load} hp</span>
      <div className="figures relative h-12 text-xs">
        {TICKS.map((tick) => (
          <span
            key={tick}
            className="absolute inset-y-0 w-px bg-grid"
            style={{ left: position(tick) }}
          />
        ))}
        <span
          className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-ink"
          style={{ left: position(pair.cnn), right: `calc(100% - ${position(pair.cnnPca)})` }}
        />
        <span
          className="absolute top-1/2 size-3 -translate-1/2 rounded-full border-2 border-ink bg-paper"
          style={{ left: position(pair.cnn) }}
        />
        <span
          className="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-trace ring-2 ring-paper"
          style={{ left: position(pair.cnnPca) }}
        />
        <span
          className="absolute top-1/2 -translate-y-1/2 bg-paper px-1"
          style={{ right: `calc(100% - ${position(pair.cnn)} + 9px)` }}
        >
          <span className="sr-only">CNN alone </span>
          {pair.cnn.toFixed(digits)}
        </span>
        <span
          className="absolute top-1/2 -translate-y-1/2 bg-paper px-1 font-medium"
          style={{ left: `calc(${position(pair.cnnPca)} + 9px)` }}
        >
          <span className="sr-only">With PCA and SVM </span>
          {pair.cnnPca.toFixed(digits)}
        </span>
      </div>
    </>
  )
}
