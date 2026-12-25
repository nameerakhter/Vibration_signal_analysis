import { BEARING, faultFrequencies } from '@/lib/bearing'

import { Group, Hint, NumberField } from './fields'
import { MARKER_KINDS, MARKERS } from './markers'
import { MAX_HARMONICS } from './search'
import type { Source } from './source'
import { useExplorerSearch } from './use-explorer-search'

export function MarkerControls({ source }: { source: Source }) {
  const [search, update] = useExplorerSearch()
  const frequencies = source.rpm ? faultFrequencies(source.rpm) : undefined
  const isUsed = search.view !== 'time' && search.view !== 'spectrogram'

  return (
    <Group title="Markers">
      <div>
        {MARKER_KINDS.map((kind) => {
          const { name, symbol, color } = MARKERS[kind]
          return (
            <label
              key={kind}
              className="grid min-h-8 cursor-pointer grid-cols-[1rem_1fr_3.5rem_5.5rem] items-center gap-2 border-b border-grid text-sm hover:bg-grid"
            >
              <input
                type="checkbox"
                style={{ accentColor: color }}
                checked={search.marks.includes(kind)}
                onChange={(event) =>
                  update({
                    marks: event.target.checked
                      ? [...search.marks, kind]
                      : search.marks.filter((mark) => mark !== kind),
                  })
                }
              />
              {name}
              <span style={{ color }} className="text-xs">
                {symbol}
              </span>
              <span className="figures text-right text-xs">
                {frequencies ? `${frequencies[kind].toFixed(2)} Hz` : 'needs rpm'}
              </span>
            </label>
          )
        })}
      </div>
      <NumberField
        label="Harmonics"
        value={search.harmonics}
        min={1}
        max={MAX_HARMONICS}
        step={1}
        integer
        onCommit={(harmonics) => update({ harmonics })}
      />
      <Hint>
        {isUsed ? '' : 'The markers apply to the three spectrum views. '}
        Calculated for the {BEARING.name} drive-end bearing with no slip. Another bearing has other
        frequencies.
      </Hint>
    </Group>
  )
}
