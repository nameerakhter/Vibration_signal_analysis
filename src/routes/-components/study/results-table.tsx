import { type Condition, CONDITIONS } from '@/lib/bearing'
import { PUBLISHED_RESULTS, type PublishedResult } from '@/lib/paper'
import { cn } from '@/lib/utils'

const CLASSES: Condition[] = ['normal', 'ball', 'inner', 'outer']
const MODELS = ['cnn', 'cnnPca'] as const
const METRICS = [
  { key: 'precision', label: 'Precision', short: 'Prec.' },
  { key: 'recall', label: 'Recall', short: 'Rec.' },
  { key: 'f1', label: 'F1', short: 'F1' },
] as const

const GAP = 'pl-5 sm:pl-12'

function ResultsTable() {
  return (
    <table className="mt-16 w-full text-sm sm:text-base">
      <caption className="mb-4 text-left text-sm text-muted">
        <span className="font-semibold text-ink">Table 1.</span> Results as printed in the paper, in
        percent. Values below 100 are in dark type.
      </caption>
      <thead>
        <tr className="border-t border-ink">
          <td />
          <th scope="colgroup" colSpan={3} className={cn('pt-2 text-right font-semibold', GAP)}>
            CNN alone
          </th>
          <th scope="colgroup" colSpan={3} className={cn('pt-2 text-right font-semibold', GAP)}>
            CNN with PCA<span className="hidden sm:inline"> and SVM</span>
          </th>
        </tr>
        <tr className="border-b border-ink text-xs sm:text-sm">
          <th scope="col" className="py-1.5 text-left font-normal">
            Class
          </th>
          {MODELS.map((model) =>
            METRICS.map((metric) => (
              <th
                key={model + metric.key}
                scope="col"
                className={cn('py-1.5 text-right font-normal', metric.key === 'precision' && GAP)}
              >
                <span className="sm:hidden">{metric.short}</span>
                <span className="hidden sm:inline">{metric.label}</span>
              </th>
            )),
          )}
        </tr>
      </thead>
      {PUBLISHED_RESULTS.map((result) => (
        <LoadGroup key={result.load} result={result} />
      ))}
    </table>
  )
}

export default ResultsTable

function LoadGroup({ result }: { result: PublishedResult }) {
  return (
    <tbody className="border-b border-ink">
      <tr>
        <th scope="rowgroup" className="pt-4 pb-1.5 text-left font-semibold whitespace-nowrap">
          {result.load} hp
        </th>
        {MODELS.map((model) => (
          <td key={model} colSpan={3} className={cn('pt-4 pb-1.5 text-right', GAP)}>
            <span className="text-muted">Accuracy </span>
            <span className="figures font-medium">{result.accuracy[model].toFixed(2)}</span>
          </td>
        ))}
      </tr>
      {CLASSES.map((condition) => (
        <tr key={condition} className="border-t border-grid">
          <th scope="row" className="py-1.5 text-left font-normal">
            <span className="sm:hidden">{SHORT_NAMES[condition]}</span>
            <span className="hidden sm:inline">{CONDITIONS[condition].label}</span>
          </th>
          {MODELS.map((model) =>
            METRICS.map(({ key }) => {
              const value = result.classes[condition][model][key]
              return (
                <td
                  key={model + key}
                  className={cn(
                    'figures py-1.5 text-right',
                    key === 'precision' && GAP,
                    value === 100 ? 'text-muted' : 'font-medium',
                  )}
                >
                  {value}
                </td>
              )
            }),
          )}
        </tr>
      ))}
    </tbody>
  )
}

const SHORT_NAMES: Record<Condition, string> = {
  normal: 'Normal',
  ball: 'Ball',
  inner: 'Inner',
  outer: 'Outer',
}
