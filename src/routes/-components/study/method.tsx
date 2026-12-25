import FigureCaption from './figure-caption'
import NetworkFigure from './network-figure'
import Section from './section'
import SignalBoundary from './signal-boundary'
import SplitFigure from './split-figure'
import type { StudyRecording } from './study-data'

function Method({ recording }: { recording: StudyRecording }) {
  return (
    <Section
      id="method"
      title="From ten seconds of vibration to one of four classes"
      intro={
        <>
          <p>
            Each motor load has four recordings, one per condition. Each recording is cut in time:
            the first 70% trains the model and the last 30% tests it. Only then is each part cut
            into overlapping windows.
          </p>
          <p>
            The order matters. Neighbouring windows share half of their samples. If the windows were
            cut first and assigned at random, the two neighbours of a test window could both be in
            the training set. Together they contain every sample of that test window.
          </p>
          <p>
            A 1D convolutional network turns each window into features. PCA reduces the features to
            50 components, and a support vector machine with an RBF kernel picks the class.
          </p>
        </>
      }
    >
      <figure className="mt-14">
        <SignalBoundary resetKey={recording.loadKey} className="h-[43.5rem] sm:h-[41rem]">
          <SplitFigure recording={recording} />
        </SignalBoundary>
        <NetworkFigure />
        <FigureCaption label="Figure 3" className="mt-10">
          The first three traces are real: CWRU file {recording.cwruFile}, outer race fault, 0 hp.
          Each line in a convolution stage is one filter, so the stages show 32, 64 and 128 lines.
          Their lengths only indicate that pooling shortens the sequence. The block diagram in the
          paper shows two convolution stages, with 32 and 64 filters. The code has a third stage
          with 128 filters, and this figure follows the code.
        </FigureCaption>
      </figure>
    </Section>
  )
}

export default Method
