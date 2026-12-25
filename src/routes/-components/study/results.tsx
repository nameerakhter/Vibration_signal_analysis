import FigureCaption from './figure-caption'
import ResultsFigure from './results-figure'
import ResultsTable from './results-table'
import Section from './section'

function Results() {
  return (
    <Section
      id="results"
      title="PCA and an SVM raised accuracy at every motor load"
      intro={
        <>
          <p>
            The main error is a ball fault read as normal. The network alone finds between 78% and
            91% of the ball fault windows. Normal precision drops at the same loads, which shows
            where most of the missed windows go.
          </p>
          <p>
            With PCA and the SVM, ball fault recall rises to between 93% and 100%. At 3 hp every
            ball fault is found. The errors left at that load are outer race faults read as inner
            race faults, which the network alone did not make.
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
