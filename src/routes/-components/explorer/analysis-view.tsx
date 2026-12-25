import { use } from 'react'

import type { PlotRange } from '@/components/signal-plot'
import { cn } from '@/lib/utils'

import { exportCsv } from './export-csv'
import { ActionButton } from './fields'
import { MarkerTable } from './marker-table'
import { PlotPane } from './plot-pane'
import { Readouts } from './readouts'
import { shownSpectrum, visibleRange, type Result } from './result'
import { verticalRanges } from './scales'
import { useExplorerSearch } from './use-explorer-search'

type AnalysisViewProps = { results: Promise<Result[]>; isStale: boolean }

/** Plot height: the first screen holds the plots, whatever their number. */
const HEIGHTS = {
  single: 'h-64 lg:h-[max(20rem,calc(100dvh-22rem))]',
  double: 'h-56 lg:h-[max(13rem,calc((100dvh-24rem)/2))]',
}

export function AnalysisView({ results: promise, isStale }: AnalysisViewProps) {
  const results = use(promise)
  const [search, update] = useExplorerSearch()
  const xRange = visibleRange(results, search)
  const { view } = results[0].analysis.plot
  const segmentTotal = segmentCount(results[0])
  const segment = search.segment && search.segment <= segmentTotal ? search.segment : undefined
  const yRanges = verticalRanges(results, xRange, segment)
  const isDouble = results.length > 1

  const zoomTo = ([from, to]: PlotRange) =>
    update({ from: rounded(from), to: rounded(to) }, { keepHistory: true })
  const resetZoom = () => {
    if (search.from !== undefined || search.to !== undefined) {
      update({ from: undefined, to: undefined }, { keepHistory: true })
    }
  }

  return (
    <>
      <div
        aria-busy={isStale}
        className={cn(
          'order-1 grid min-w-0 content-start gap-6 bg-paper pb-3 transition-opacity delay-150',
          isStale && 'opacity-50',
          !isDouble &&
            (view !== 'segments' || segment) &&
            'max-lg:sticky max-lg:top-14 max-lg:z-10',
        )}
      >
        {segment && (
          <nav aria-label="Segments" className="flex flex-wrap gap-2">
            <ActionButton onClick={() => update({ segment: undefined })}>All segments</ActionButton>
            <ActionButton disabled={segment === 1} onClick={() => update({ segment: segment - 1 })}>
              Previous
            </ActionButton>
            <ActionButton
              disabled={segment === segmentTotal}
              onClick={() => update({ segment: segment + 1 })}
            >
              Next
            </ActionButton>
          </nav>
        )}
        {results.map((result, index) => (
          <PlotPane
            key={result.tag}
            result={result}
            search={{ ...search, segment }}
            showTag={isDouble}
            xRange={xRange}
            yRange={yRanges[index]}
            maxFrequency={Math.min(...results.map((item) => item.source.fs / 2))}
            onSelectRange={zoomTo}
            onReset={resetZoom}
            onOpenSegment={(next) => update({ segment: next }, { keepHistory: true })}
            className={isDouble ? HEIGHTS.double : HEIGHTS.single}
          />
        ))}
      </div>
      <div className="order-3 grid min-w-0 content-start gap-8">
        <Readouts results={results} />
        <div className={cn('grid gap-8 empty:hidden', isDouble && 'xl:grid-cols-2')}>
          {results.map((result) => {
            const spectrum = shownSpectrum(result.analysis, segment)
            return (
              spectrum && (
                <MarkerTable
                  key={result.tag}
                  result={result}
                  spectrum={spectrum}
                  search={search}
                  showTag={isDouble}
                />
              )
            )
          })}
        </div>
        <div>
          <ActionButton onClick={() => exportCsv(results, xRange, segment)}>
            Save plot data as CSV
          </ActionButton>
        </div>
      </div>
    </>
  )
}

function segmentCount({ analysis: { plot } }: Result) {
  return plot.view === 'segments' ? plot.segments.length : 0
}

function rounded(value: number) {
  return Number(value.toPrecision(6))
}
