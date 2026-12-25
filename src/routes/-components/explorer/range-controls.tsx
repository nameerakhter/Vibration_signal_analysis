import { ChoiceField, Group, Hint, NumberField } from './fields'
import { MAX_SAMPLES, MIN_SAMPLES } from './search'
import { selectedRange, type Source } from './source'
import { useExplorerSearch } from './use-explorer-search'

const PRESETS = [1200, 12_000, 60_000]

export function RangeControls({ source }: { source: Source }) {
  const [search, update] = useExplorerSearch()
  const length = source.samples.length
  const { start, count } = selectedRange(length, search)
  const setRange = (next: { start?: number; count?: number }) =>
    update({ ...next, from: undefined, to: undefined })

  return (
    <Group title="Range">
      <NumberField
        label="First sample"
        value={start}
        min={0}
        max={length - MIN_SAMPLES}
        step={1000}
        integer
        onCommit={(value) => setRange({ start: value })}
      />
      <NumberField
        label="Samples"
        value={count}
        min={MIN_SAMPLES}
        max={Math.min(MAX_SAMPLES, length - start)}
        step={1000}
        integer
        onCommit={(value) => setRange({ count: value })}
      />
      <div className="flex border border-rule bg-sheet">
        {PRESETS.filter((preset) => preset < length).map((preset) => (
          <button
            key={preset}
            type="button"
            className="figures h-8 flex-1 border-r border-rule text-xs hover:bg-grid"
            aria-label={`Use ${preset} samples`}
            onClick={() => setRange({ count: preset })}
          >
            {preset.toLocaleString('en')}
          </button>
        ))}
        <button
          type="button"
          className="h-8 flex-1 text-xs hover:bg-grid"
          onClick={() => setRange({ start: 0, count: undefined })}
        >
          Full length
        </button>
      </div>
      <Hint>
        <span className="figures">
          {(start / source.fs).toFixed(3)} to {((start + count) / source.fs).toFixed(3)} s of{' '}
          {(length / source.fs).toFixed(3)} s
        </span>
        {length > MAX_SAMPLES &&
          `. One analysis takes up to ${MAX_SAMPLES.toLocaleString('en')} samples.`}
      </Hint>
      <ChoiceField
        label="Scale"
        value={search.scale}
        options={[
          { value: 'raw', label: source.unit === 'g' ? 'Raw, in g' : 'Raw' },
          { value: 'normalized', label: 'Normalized' },
        ]}
        onChange={(scale) => update({ scale })}
      />
      {search.scale === 'normalized' && (
        <Hint>
          Min-max to −1..1, then the mean is subtracted. The readings stay in {source.unit}.
        </Hint>
      )}
    </Group>
  )
}
