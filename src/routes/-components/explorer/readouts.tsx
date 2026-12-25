import { significant } from './format'
import type { Result } from './result'

export function Readouts({ results }: { results: Result[] }) {
  const columns = results.map(readings)
  return (
    <dl className="grid grid-cols-2 border-t border-ink sm:grid-cols-4 2xl:grid-cols-8">
      {columns[0].map(({ label }, row) => (
        <div key={label} className="border-b border-rule py-2 pr-3">
          <dt className="text-xs text-muted">{label}</dt>
          {columns.map((column, index) => (
            <dd key={results[index].tag} className="figures text-sm">
              {results.length > 1 && (
                <span className="mr-2 font-sans text-xs text-muted">{results[index].tag}</span>
              )}
              {column[row].value}
            </dd>
          ))}
        </div>
      ))}
    </dl>
  )
}

function readings({ source, analysis }: Result) {
  const { statistics, duration, dominant } = analysis
  const { unit } = source
  const flat = statistics.rms === 0
  return [
    { label: 'RMS', value: `${significant(statistics.rms)} ${unit}` },
    { label: 'Peak', value: `${significant(statistics.peak)} ${unit}` },
    { label: 'Crest factor', value: flat ? 'none' : statistics.crest.toFixed(2) },
    {
      label: 'Kurtosis (Gaussian is 3)',
      value: flat ? 'none' : statistics.kurtosis.toFixed(2),
    },
    {
      label: 'Dominant frequency',
      value: dominant && !flat ? `${dominant.frequency.toFixed(1)} Hz` : 'none',
    },
    { label: 'Mean, removed', value: `${significant(statistics.mean, 3)} ${unit}` },
    { label: 'Duration', value: `${duration.toFixed(3)} s` },
    { label: 'Spectrum line spacing', value: `${significant(1 / duration, 3)} Hz` },
  ]
}
