import { Suspense, use } from 'react'

import { MarkerControls } from './marker-controls'
import { RangeControls } from './range-controls'
import { visibleRange, type Result } from './result'
import type { Source } from './source'
import { useExplorerSearch } from './use-explorer-search'
import { ViewControls } from './view-controls'

type SignalControlsProps = { source: Source; results: Promise<Result[]> }

export function SignalControls({ source, results }: SignalControlsProps) {
  return (
    <>
      <RangeControls source={source} />
      <Suspense fallback={<ViewControls source={source} visible={undefined} />}>
        <ViewControlsWithRange source={source} results={results} />
      </Suspense>
      <MarkerControls source={source} />
    </>
  )
}

function ViewControlsWithRange({ source, results }: SignalControlsProps) {
  const [search] = useExplorerSearch()
  return <ViewControls source={source} visible={visibleRange(use(results), search)} />
}
