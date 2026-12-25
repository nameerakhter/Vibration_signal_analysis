import { CONDITIONS } from '@/lib/bearing'
import type { Results as ResultsData } from '@/lib/model/data'
import { PUBLISHED_RESULTS } from '@/lib/paper'

import MatrixTable from './matrix-table'
import SeedStrip from './seed-strip'

type ResultsProps = { results: ResultsData }

const LOAD_LABELS = ['0 hp', '1 hp', '2 hp', '3 hp']

function Results({ results }: ResultsProps) {
  const { loads, seeds, windows, classes, crossLoad } = results
  const allSeeds = loads.flatMap((row) => row.cnnPca.seeds)
  const range: [number, number] = [Math.floor(Math.min(...allSeeds)), 100]
  const transfer = crossLoad.mean.flatMap((row, i) => row.filter((_, j) => i !== j))
  const crossLowest = Math.min(...crossLoad.mean.flat())
  const largestGap = Math.max(
    ...loads.map((row) => Math.abs(row.cnnPca.mean - row.untrainedCnn.mean)),
  )
  const activeFeatures = loads.flatMap((row) => row.activeFeatures)
  const sparseRuns = activeFeatures.filter((count) => count < 100).length

  return (
    <>
      <h2 className="font-wide text-3xl sm:text-4xl">Results of the 2026 re-run</h2>
      <p className="mt-4 max-w-prose text-muted">
        We trained the method {seeds.length} times for each load, with a different random seed each
        time. Every run uses {windows.train} training windows and {windows.test} test windows. The
        deviation is the sample standard deviation over the {seeds.length} seeds.
      </p>

      <h3 className="mt-12 text-xl">Accuracy when training and testing at the same load</h3>
      <table className="mt-4 w-full text-left text-sm sm:text-base">
        <thead className="border-b border-ink text-sm">
          <tr>
            <th className="py-2 pr-3 align-bottom font-semibold">Load</th>
            <th className="hidden w-1/3 py-2 pr-10 align-bottom font-semibold md:table-cell">
              Each seed
              <span className="figures flex justify-between font-normal text-muted">
                <span>{range[0]} %</span>
                <span>{range[1]} %</span>
              </span>
            </th>
            <th className="py-2 pr-3 text-right align-bottom font-semibold">2026 re-run, %</th>
            <th className="py-2 pr-3 text-right align-bottom font-semibold">Untrained CNN, %</th>
            <th className="py-2 text-right align-bottom font-semibold">Published 2025, %</th>
          </tr>
        </thead>
        <tbody>
          {loads.map(({ load, cnnPca, untrainedCnn }) => (
            <tr key={load} className="border-b border-rule">
              <th className="py-3 pr-3 font-semibold whitespace-nowrap">{load} hp</th>
              <td className="hidden pr-10 md:table-cell">
                <SeedStrip values={cnnPca.seeds} mean={cnnPca.mean} range={range} />
              </td>
              <td className="figures py-3 pr-3 text-right">{formatSummary(cnnPca)}</td>
              <td className="figures py-3 pr-3 text-right">{formatSummary(untrainedCnn)}</td>
              <td className="figures py-3 text-right">
                {PUBLISHED_RESULTS.find((row) => row.load === load)?.accuracy.cnnPca.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-6 grid gap-x-16 gap-y-4 text-muted md:grid-cols-2">
        <p className="max-w-prose">
          The re-run uses three trained convolution layers, PCA to 50 components and an RBF SVM with
          C = 2. The network is trained for one epoch with Adam. It has no classification layer, so
          the loss is cross-entropy on the flattened features themselves. The published column shows
          the CNN with PCA result as printed in the paper.
        </p>
        <p className="max-w-prose">
          The untrained column is a baseline. Its convolutions keep their random starting weights,
          there is no PCA, and the SVM uses C = 1. The two mean accuracies differ by less than{' '}
          {Math.ceil(largestGap)} points, so these four classes are easy to separate under this
          split. In {sparseRuns} of the {activeFeatures.length} trained networks, fewer than 100 of
          the 1024 features respond to any training window.
        </p>
      </div>

      <h3 className="mt-16 text-xl">Which classes are confused</h3>
      <p className="mt-2 max-w-prose text-muted">
        Mean number of test windows per seed, out of 69 for each class. Most errors are ball faults
        read as normal.
      </p>
      <div className="mt-6 grid gap-x-10 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
        {loads.map(({ load, confusion }) => (
          <MatrixTable
            key={load}
            caption={`${load} hp`}
            rowTitle="True"
            columnTitle="Predicted"
            labels={classes.map((condition) => CONDITIONS[condition].short)}
            values={confusion}
            format={(value) => (value === 0 ? '0' : value.toFixed(1))}
            tint={(value) => (value === 0 ? 0 : 0.2 + (0.8 * value) / 69)}
          />
        ))}
      </div>
      <p className="mt-4 text-sm text-muted">
        {classes
          .map((condition) => `${CONDITIONS[condition].short} is ${CONDITIONS[condition].label}`)
          .join(', ')}
        .
      </p>

      <h3 className="mt-16 text-xl">Accuracy when the test load is different</h3>
      <div className="mt-2 grid gap-x-16 gap-y-6 lg:grid-cols-[2fr_3fr]">
        <p className="max-w-prose text-muted">
          Each row is a model trained at one load, and each column is the load it is tested on. The
          diagonal repeats the table above. Away from the diagonal, mean accuracy lies between{' '}
          <span className="figures whitespace-nowrap">{Math.min(...transfer).toFixed(2)} %</span>{' '}
          and{' '}
          <span className="figures whitespace-nowrap">{Math.max(...transfer).toFixed(2)} %</span>.
        </p>
        <MatrixTable
          caption="Accuracy in percent, mean and deviation"
          rowTitle="Trained"
          columnTitle="Tested"
          labels={LOAD_LABELS}
          values={crossLoad.mean}
          format={(value, i, j) => (
            <>
              {value.toFixed(2)}
              <span className="block text-xs">± {crossLoad.std[i][j].toFixed(2)}</span>
            </>
          )}
          tint={(value) => (value - crossLowest) / (100 - crossLowest)}
        />
      </div>
      <p className="mt-8 text-sm text-muted">
        Versions:{' '}
        <span className="figures">
          {Object.entries(results.versions)
            .map(([name, version]) => `${name} ${version}`)
            .join(', ')}
        </span>
      </p>
    </>
  )
}

export default Results

function formatSummary({ mean, std }: { mean: number; std: number }) {
  return (
    <>
      {mean.toFixed(2)}{' '}
      <span className="block whitespace-nowrap text-muted sm:inline">± {std.toFixed(2)}</span>
    </>
  )
}
