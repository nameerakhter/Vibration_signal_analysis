import type { Condition } from '@/lib/bearing'
import { countVotes, type Vote } from '@/lib/model/inference'
import { cn } from '@/lib/utils'

import { ClassName } from './class-mark'

type VerdictProps = { votes: Vote[]; predicted: Condition; truth: Condition; noise: number }

function Verdict({ votes, predicted, truth, noise }: VerdictProps) {
  const correct = predicted === truth
  const voteCount = `${countVotes(votes, predicted)} of 3 votes`
  return (
    <div
      role="status"
      className="sticky top-14 z-30 grid grid-cols-[1fr_auto] gap-x-4 border-b border-ink bg-paper py-1.5 text-sm md:grid-cols-[auto_auto_1fr] md:gap-x-12 md:py-3 md:text-base"
    >
      <p className="flex items-center md:block">
        <span className="inline-block w-20 text-muted md:block md:w-auto md:text-sm">
          Predicted
        </span>
        <strong className="font-semibold md:text-xl">
          <ClassName condition={predicted} />
        </strong>
      </p>
      <p className="self-center text-right md:hidden">{voteCount}</p>
      <p className="flex items-center md:block">
        <span className="inline-block w-20 text-muted md:block md:w-auto md:text-sm">
          True class
        </span>
        <strong className="font-semibold md:text-xl">
          <ClassName condition={truth} />
        </strong>
      </p>
      <p
        className={cn('self-center text-right md:self-end', !correct && 'font-semibold text-trace')}
      >
        <span className="md:hidden">{correct ? 'Correct' : 'Model is wrong'}</span>
        <span className="hidden md:inline">
          {correct ? 'Correct' : 'The model is wrong here'}
          {noise > 0 && ' with added noise'}, {voteCount}
        </span>
      </p>
    </div>
  )
}

export default Verdict
