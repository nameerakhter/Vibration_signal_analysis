import { Suspense, useDeferredValue, useMemo } from 'react'

import type { Samples } from '@/lib/dsp/fft'
import type { Recording } from '@/lib/recordings'

import { AnalysisView } from './analysis-view'
import { SignalControls } from './control-panel'
import { DropZone } from './drop-zone'
import { requestAnalysis } from './request-analysis'
import type { Result } from './result'
import { LOCAL_FILE, type Search } from './search'
import { bundledSource, envelopeBand, fileSource, selectedRange, type Source } from './source'
import { SourceControls } from './source-controls'
import { NoFile, PlotSkeleton } from './states'
import { useExplorerSearch } from './use-explorer-search'
import { useSignalFile } from './use-signal-file'

export type LoadedRecording = { recording: Recording; samples: Samples }

type ExplorerProps = {
  recordings: Recording[]
  /** Null when the link points to a local file. */
  primary: LoadedRecording | null
  comparison: LoadedRecording | null
}

export function Explorer({ recordings, primary, comparison }: ExplorerProps) {
  const [search] = useExplorerSearch()
  const { file, reading, error, open } = useSignalFile()
  const openFile = (picked: File) => void open(picked)

  const local = search.rec === LOCAL_FILE && file ? fileSource(file, search) : undefined
  const source =
    local ?? (primary ? bundledSource(primary.recording, primary.samples, search.rpm) : undefined)
  const other = comparison ? bundledSource(comparison.recording, comparison.samples) : undefined
  const latest = useResults(source, other, search)
  const results = useDeferredValue(latest)

  return (
    <DropZone onFile={openFile}>
      <div className="mx-auto max-w-[88rem] px-4 py-5 sm:px-8">
        <h1 className="mb-5 font-wide text-2xl">Signal explorer</h1>
        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:gap-x-10">
          {results ? (
            <Suspense fallback={<PlotSkeleton />}>
              <AnalysisView results={results} isStale={results !== latest} />
            </Suspense>
          ) : (
            <NoFile reading={reading} onFile={openFile} />
          )}
          <div className="order-2 grid content-start md:max-lg:grid-cols-2 md:max-lg:gap-x-8 lg:row-span-2">
            <SourceControls
              recordings={recordings}
              file={file}
              source={source}
              comparison={other}
              reading={reading}
              fileError={error}
              onFile={openFile}
            />
            {source && results && <SignalControls source={source} results={results} />}
          </div>
        </div>
      </div>
    </DropZone>
  )
}

/** One promise per set of settings. The zoom is not a setting: it needs no new calculation. */
function useResults(source: Source | undefined, other: Source | undefined, search: Search) {
  const { view, scale, win, lo, hi, segments, start, count } = search
  const sourceKey = source && [source.title, source.id, source.fs, source.rpm].join()
  return useMemo(
    () => {
      if (!source) return undefined
      const settings = { view, scale, win, lo, hi, segments }
      const analyzed = [source, other].map((item, index) =>
        item ? resultFor(item, index === 0 ? 'A' : 'B', { ...settings, start, count }) : [],
      )
      return Promise.all(analyzed.flat())
    },
    // The sources are rebuilt on each render; their samples and labels identify them.
    [source?.samples, sourceKey, other?.samples, view, scale, win, lo, hi, segments, start, count],
  )
}

type Settings = Pick<
  Search,
  'view' | 'scale' | 'win' | 'lo' | 'hi' | 'segments' | 'start' | 'count'
>

async function resultFor(source: Source, tag: Result['tag'], settings: Settings): Promise<Result> {
  const range = selectedRange(source.samples.length, settings)
  const analysis = await requestAnalysis({
    ...settings,
    ...envelopeBand(settings, source.fs),
    samples: source.samples.subarray(range.start, range.start + range.count),
    fs: source.fs,
    startTime: range.start / source.fs,
  })
  const span: Result['span'] = [range.start / source.fs, (range.start + range.count) / source.fs]
  const plotUnit = settings.scale === 'raw' ? source.unit : 'normalized'
  return { tag, source, analysis, span, plotUnit }
}
