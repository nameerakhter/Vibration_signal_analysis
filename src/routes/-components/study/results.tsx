import { Link } from '@tanstack/react-router'

import FigureCaption from './figure-caption'
import ResultsFigure from './results-figure'
import ResultsTable from './results-table'
import Section from './section'

function Results() {
  return (
    <Section
      id="results"
      title="In the paper, accuracy is higher with PCA at every motor load"
      intro={
        <>
          <p>
            These are the published values. The 2026 re-run is on the{' '}
            <Link to="/model" className="underline underline-offset-4 hover:text-trace">
              Model page
            </Link>
            .
          </p>
          <p>
            The main error is a ball fault read as normal. The CNN finds between 78% and 91% of the
            ball fault windows. Its normal precision is below 100% at every load, which shows where
            most of the missed windows go.
          </p>
          <p>
            For the CNN with PCA, ball fault recall is between 93% and 100%. At 3 hp every ball
            fault is found. The errors left at that load are outer race faults read as inner race
            faults. The CNN without PCA did not make those errors.
          </p>
        </>
      }
    >
      <figure className="mt-14">
        <ResultsFigure />
        <FigureCaption label="Figure 4" className="mt-6">
          Published accuracy, ball fault recall and normal precision at each motor load, in percent.
          All three panels share one scale, which starts at 75%.
        </FigureCaption>
      </figure>
      <ResultsTable />
    </Section>
  )
}

export default Results
