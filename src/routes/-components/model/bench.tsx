import { CatchBoundary } from '@tanstack/react-router'
import { Suspense, useState } from 'react'

import type { Condition } from '@/lib/bearing'
import type { Model, TestWindow } from '@/lib/model/data'

import Controls, { type Selection } from './controls'
import LoadError from './load-error'
import { HELD_OUT } from './position'
import Stages from './stages'

type BenchProps = {
  model: Model
  testWindows: TestWindow[]
  condition: Condition
  load: number
  signal: Promise<Float32Array>
  onSelect: (selection: Partial<Selection>) => void
}

function Bench({ model, testWindows, condition, load, signal, onSelect }: BenchProps) {
  const [start, setStart] = useState(HELD_OUT.start)
  const [noise, setNoise] = useState(0)
  const loadWindows = testWindows.filter((item) => item.load === load)
  const misread = loadWindows.filter(
    (item) => item.condition === condition && item.predicted !== condition,
  )
  const recording = `${condition}-${load}`

  return (
    <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[21rem_minmax(0,1fr)]">
      <Controls
        condition={condition}
        load={load}
        trainingLoad={model.load}
        start={start}
        noise={noise}
        misread={misread.map((item) => item.start)}
        onSelect={onSelect}
        onStart={setStart}
        onNoise={setNoise}
      />
      <CatchBoundary
        getResetKey={() => signal}
        errorComponent={({ error }) => (
          <LoadError title="The recording did not load." error={error} />
        )}
      >
        <Suspense key={recording} fallback={<StagesLoading />}>
          <Stages
            model={model}
            loadWindows={loadWindows}
            condition={condition}
            load={load}
            signal={signal}
            start={start}
            noise={noise}
          />
        </Suspense>
      </CatchBoundary>
    </div>
  )
}

export default Bench

function StagesLoading() {
  return (
    <p role="status" className="min-h-[120rem] border-b border-rule py-3 text-muted">
      Loading the recording
    </p>
  )
}
