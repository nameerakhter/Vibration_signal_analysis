import Section from './section'

const LINK = 'underline underline-offset-4 hover:text-trace'

function Limits() {
  return (
    <Section
      id="limits"
      title="What these results do not show"
      intro={
        <>
          <h3 className="text-xl">The test set holds no new bearing</h3>
          <p>
            For each class, the training and test windows come from the same recording of the same
            physical bearing. The 2026 re-run splits each recording by time, which keeps the samples
            apart. That still does not test the method on a bearing it has never met.
          </p>
          <p>
            This is a known problem with the CWRU data.{' '}
            <a className={LINK} href="https://arxiv.org/abs/2509.22267">
              Vieira et al.
            </a>{' '}
            describe this kind of split as leakage, even when the segments do not overlap in time,
            and argue for a split by bearing.{' '}
            <a className={LINK} href="https://arxiv.org/abs/2407.14625">
              Rosa et al.
            </a>{' '}
            report that common CWRU splits give over-optimistic results. They also note that the
            data set has only one healthy bearing configuration. Expect lower accuracy on a new
            bearing than the values above.
          </p>
          <h3 className="pt-4 text-xl">One defect size</h3>
          <p>
            Every faulty bearing here has a pit 0.007 in wide, cut by electro-discharge machining.
            The CWRU set also has larger pits, up to 0.040 in. This study does not cover them, or
            wear that grows naturally.
          </p>
          <h3 className="pt-4 text-xl">Laboratory data</h3>
          <p>
            The recordings come from one 2 hp motor on a test stand, with one fault at a time. A
            machine in service may add other vibration sources and changing loads.
          </p>
        </>
      }
    />
  )
}

export default Limits
