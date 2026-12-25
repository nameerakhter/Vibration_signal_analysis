import type { PlotRange } from '@/components/signal-plot'

import { ActionButton, ChoiceField, Group, Hint, NumberField } from './fields'
import { MAX_SEGMENTS, VIEWS, type View } from './search'
import type { Source } from './source'
import { useExplorerSearch } from './use-explorer-search'

const VIEW_KEYS = Object.keys(VIEWS) as View[]

type ViewControlsProps = {
  source: Source
  /** Range on screen. Undefined until the first result. */
  visible: PlotRange | undefined
}

export function ViewControls({ source, visible }: ViewControlsProps) {
  const [search, update] = useExplorerSearch()
  const { view } = search
  const nyquist = source.fs / 2
  const inSeconds = view === 'time' || view === 'spectrogram'

  return (
    <Group title="View">
      <div role="radiogroup" aria-label="View" className="mb-1">
        {VIEW_KEYS.map((key) => (
          <label
            key={key}
            className="flex min-h-8 cursor-pointer items-center gap-3 border-b border-grid text-sm hover:bg-grid has-checked:font-semibold"
          >
            <input
              type="radio"
              name="view"
              className="accent-trace"
              checked={key === view}
              onChange={() =>
                update({ view: key, from: undefined, to: undefined, segment: undefined })
              }
            />
            {VIEWS[key]}
          </label>
        ))}
      </div>
      {view === 'envelope' && (
        <>
          <NumberField
            label="Band from"
            unit="Hz"
            value={search.lo}
            min={0}
            max={Math.min(search.hi, nyquist) - 50}
            step={100}
            onCommit={(lo) => update({ lo })}
          />
          <NumberField
            label="Band to"
            unit="Hz"
            value={Math.min(search.hi, nyquist)}
            min={search.lo + 50}
            max={nyquist}
            step={100}
            onCommit={(hi) => update({ hi })}
          />
          <Hint>Put the band on a resonance that you see in the amplitude spectrum.</Hint>
        </>
      )}
      {view === 'segments' && (
        <NumberField
          label="Segments"
          value={search.segments}
          min={1}
          max={MAX_SEGMENTS}
          step={1}
          integer
          onCommit={(segments) => update({ segments, segment: undefined })}
        />
      )}
      {!inSeconds && (
        <ChoiceField
          label="Window"
          value={search.win}
          options={[
            { value: 'hann', label: 'Hann' },
            { value: 'none', label: 'None' },
          ]}
          onChange={(win) => update({ win })}
        />
      )}
      {visible && (
        <>
          <NumberField
            label="Axis from"
            unit={inSeconds ? 's' : 'Hz'}
            value={visible[0]}
            min={0}
            max={visible[1]}
            step={inSeconds ? 0.1 : 50}
            onCommit={(from) => update({ from, to: visible[1] })}
          />
          <NumberField
            label="Axis to"
            unit={inSeconds ? 's' : 'Hz'}
            value={visible[1]}
            min={visible[0]}
            max={inSeconds ? Number.MAX_SAFE_INTEGER : Math.max(nyquist, 24_000)}
            step={inSeconds ? 0.1 : 50}
            onCommit={(to) => update({ from: visible[0], to })}
          />
        </>
      )}
      <ActionButton
        disabled={search.from === undefined && search.to === undefined}
        onClick={() => update({ from: undefined, to: undefined })}
      >
        Reset zoom
      </ActionButton>
      <Hint>Drag across a plot to zoom. Double-click it to reset.</Hint>
    </Group>
  )
}
