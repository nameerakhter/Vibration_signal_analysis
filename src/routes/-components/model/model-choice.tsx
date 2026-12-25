import type { Model, Results } from '@/lib/model/data'

type ModelChoiceProps = { model: Model; results: Results }

function ModelChoice({ model, results }: ModelChoiceProps) {
  const row = results.loads.find((item) => item.load === model.load)
  if (!row) return null
  const counts = results.loads.flatMap((item) => item.activeFeatures)
  const sparse = counts.filter((count) => count < 100).length
  return (
    <section className="grid gap-x-16 gap-y-4 lg:grid-cols-[2fr_3fr]">
      <h2 className="font-wide text-2xl">Which network runs on this page</h2>
      <div className="grid max-w-prose gap-4 text-muted">
        <p>
          We trained {results.seeds.length} networks at {model.load} hp. This page runs seed{' '}
          {model.seed}, the network that keeps the most features active: {model.activeFeatures} of
          1024. Accuracy played no part in the choice. This network scores{' '}
          <span className="figures whitespace-nowrap">
            {model.accuracy[model.load].toFixed(2)} %
          </span>{' '}
          on the test windows at {model.load} hp. The mean of all {results.seeds.length} seeds is{' '}
          <span className="figures whitespace-nowrap">
            {row.cnnPca.mean.toFixed(2)} ± {row.cnnPca.std.toFixed(2)} %
          </span>
          .
        </p>
        <p>
          It is not a typical network. In {sparse} of the {counts.length} networks from all four
          loads, one epoch of training leaves fewer than 100 of the 1024 features active. Their
          activation maps are almost empty.
        </p>
      </div>
    </section>
  )
}

export default ModelChoice
