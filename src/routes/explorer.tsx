import { createFileRoute, stripSearchParams } from '@tanstack/react-router'

import { fetchRecordings, fetchSignal, type Recording } from '@/lib/recordings'

import { Explorer, type LoadedRecording } from './-components/explorer/explorer'
import { LOCAL_FILE, SEARCH_DEFAULTS, searchSchema } from './-components/explorer/search'
import { LoadError, PageSkeleton } from './-components/explorer/states'

export const Route = createFileRoute('/explorer')({
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams(SEARCH_DEFAULTS)] },
  loaderDeps: ({ search }) => ({ rec: search.rec, vs: search.vs }),
  loader: async ({ deps: { rec, vs } }) => {
    const recordings = await fetchRecordings()
    const [primary, comparison] = await Promise.all([
      rec === LOCAL_FILE ? null : loadRecording(recordings, rec),
      vs ? loadRecording(recordings, vs) : null,
    ])
    return { recordings, primary, comparison }
  },
  staleTime: Infinity,
  component: Page,
  pendingComponent: PageSkeleton,
  errorComponent: LoadError,
})

function Page() {
  return <Explorer {...Route.useLoaderData()} />
}

async function loadRecording(recordings: Recording[], id: string): Promise<LoadedRecording> {
  const recording = recordings.find((item) => item.id === id)
  if (!recording) throw new Error(`There is no recording with the name "${id}"`)
  return { recording, samples: await fetchSignal(id) }
}
