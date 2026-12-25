import { CONDITIONS, type Condition } from '@/lib/bearing'
import { countVotes, type Vote } from '@/lib/model/inference'

import { ClassName } from './class-mark'

type VotesTableProps = { votes: Vote[]; classes: Condition[] }

function VotesTable({ votes, classes }: VotesTableProps) {
  const max = Math.max(2, ...votes.map((vote) => Math.abs(vote.decision)))
  return (
    <section className="mt-14">
      <h2 className="font-wide text-2xl">Six pairwise votes</h2>
      <p className="mt-2 max-w-prose text-muted">
        The SVM compares every pair of classes. A positive decision value votes for the first class
        of the pair, a negative one for the second. The class with the most votes is the prediction.
      </p>
      <table className="mt-5 w-full text-left text-sm">
        <thead className="border-b border-ink">
          <tr>
            <th className="py-2 pr-3 font-semibold">Pair</th>
            <th className="hidden w-2/5 py-2 pr-4 font-semibold sm:table-cell">
              <span className="flex justify-between">
                <span>Second class</span>
                <span>First class</span>
              </span>
            </th>
            <th className="py-2 pr-6 text-right font-semibold">Decision</th>
            <th className="py-2 font-semibold">Vote</th>
          </tr>
        </thead>
        <tbody>
          {votes.map(({ a, b, decision, winner }) => (
            <tr key={a + b} className="border-b border-rule">
              <td className="py-2.5 pr-3">
                {CONDITIONS[a].label} or {CONDITIONS[b].label.toLowerCase()}
              </td>
              <td className="hidden pr-4 sm:table-cell">
                <svg
                  aria-hidden
                  viewBox="-1 0 2 1"
                  preserveAspectRatio="none"
                  className="h-4 w-full"
                >
                  <rect
                    x={Math.min(0, decision / max)}
                    width={Math.abs(decision) / max}
                    height={1}
                    fill={CONDITIONS[winner].color}
                  />
                  <line y2={1} stroke="var(--color-ink)" vectorEffect="non-scaling-stroke" />
                </svg>
              </td>
              <td className="figures py-2.5 pr-6 text-right">
                {decision > 0 && '+'}
                {decision.toFixed(3)}
              </td>
              <td className="py-2.5">
                <ClassName condition={winner} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-5 text-sm font-semibold">Votes for each class</p>
      <dl className="mt-2 flex flex-wrap gap-x-10 gap-y-2 text-sm">
        {classes.map((condition) => (
          <div key={condition} className="flex gap-3">
            <dt>
              <ClassName condition={condition} />
            </dt>
            <dd className="figures">{countVotes(votes, condition)} of 3</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default VotesTable
