import { createFileRoute, type ErrorComponentProps } from '@tanstack/react-router'
import { z } from 'zod'

import { fetchModelData } from '@/lib/model/data'
import { fetchSignal } from '@/lib/recordings'

import Bench from './-components/model/bench'
import Limits from './-components/model/limits'
import LoadError from './-components/model/load-error'
import ModelChoice from './-components/model/model-choice'
import Results from './-components/model/results'

const searchSchema = z.object({
  condition: z.enum(['normal', 'ball', 'inner', 'outer']).optional().catch(undefined),
  load: z.literal([0, 1, 2, 3]).optional().catch(undefined),
})

export const Route = createFileRoute('/model')({
  validateSearch: searchSchema,
  loaderDeps: ({ search: { condition = 'outer', load = 0 } }) => ({ condition, load }),
  loader: async ({ deps: { condition, load } }) => {
    const signal = fetchSignal(`${condition}-${load}`)
    return { condition, load, signal, ...(await fetchModelData()) }
  },
  pendingMs: 200,
  pendingComponent: Loading,
  errorComponent: Failed,
  component: Page,
})

function Page() {
  const { condition, load, signal, model, testWindows, results } = Route.useLoaderData()
  const navigate = Route.useNavigate()
  return (
    <div className="mx-auto max-w-[88rem] px-4 pt-12 pb-24 sm:px-8 sm:pt-16">
      <Header />
      <div className="mt-12 border-t border-ink pt-8">
        <Bench
          model={model}
          testWindows={testWindows}
          condition={condition}
          load={load}
          signal={signal}
          onSelect={(search) =>
            void navigate({
              search: { condition, load, ...search },
              replace: true,
              resetScroll: false,
            })
          }
        />
      </div>
      <div className="mt-20 border-t border-rule pt-8">
        <ModelChoice model={model} results={results} />
      </div>
      <div className="mt-24 border-t border-ink pt-8">
        <Results results={results} />
      </div>
      <div className="mt-24 border-t border-ink pt-8">
        <Limits results={results} />
      </div>
    </div>
  )
}

function Header() {
  return (
    <header className="grid gap-x-16 gap-y-6 lg:grid-cols-[3fr_2fr] lg:items-end">
      <h1 className="font-wide text-4xl sm:text-6xl">The classifier, one window at a time</h1>
      <p className="max-w-prose text-muted">
        Pick a bearing recording and move through the part that was kept out of training. Your
        browser runs the full network on each window. This model is a 2026 re-implementation of the
        published method. It does not use the original 2024 weights.
      </p>
    </header>
  )
}

function Loading() {
  return (
    <div className="mx-auto max-w-[88rem] px-4 pt-12 pb-24 sm:px-8 sm:pt-16">
      <Header />
      <div className="mt-12 min-h-dvh border-t border-ink pt-8">
        <p role="status">Loading the model weights</p>
      </div>
    </div>
  )
}

function Failed({ error }: ErrorComponentProps) {
  return (
    <div className="mx-auto max-w-[88rem] px-4 pt-12 pb-24 sm:px-8 sm:pt-16">
      <Header />
      <div className="mt-12 min-h-dvh border-t border-ink pt-8">
        <LoadError title="The model did not load." error={error} />
      </div>
    </div>
  )
}
