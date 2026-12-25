import type { Condition } from '@/lib/bearing'
import { countVotes, type Vote } from '@/lib/model/inference'
import { cn } from '@/lib/utils'

import { ClassName } from './class-mark'

type VerdictProps = { votes: Vote[]; predicted: Condition; truth: Condition; noise: number }

function Verdict({ votes, predicted, truth, noise }: VerdictProps) {
  const correct = predicted === truth
  return (
    <div
      role="status"
      className="sticky top-14 z-30 grid grid-cols-2 gap-x-6 gap-y-1 border-b border-ink bg-paper py-3 sm:grid-cols-[auto_auto_1fr] sm:gap-x-12"
    >
      <p>
        <span className="block text-sm text-muted">Predicted</span>
        <strong className="font-semibold sm:text-xl">
          <ClassName condition={predicted} />
        </strong>
      </p>
      <p>
        <span className="block text-sm text-muted">True class</span>
        <strong className="font-semibold sm:text-xl">
          <ClassName condition={truth} />
        </strong>
      </p>
      <p
        className={cn(
          'col-span-2 self-end sm:col-span-1 sm:text-right',
          !correct && 'font-semibold text-trace',
        )}
      >
        {correct ? 'Correct' : 'The model is wrong here'}
        {noise > 0 && ' with added noise'}, {countVotes(votes, predicted)} of 3 votes
      </p>
    </div>
  )
}

export default Verdict
