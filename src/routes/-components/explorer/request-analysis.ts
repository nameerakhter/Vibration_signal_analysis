import type { Analysis, AnalysisRequest } from './analyze'

type Pending = { resolve: (analysis: Analysis) => void; reject: (error: Error) => void }

const pending = new Map<number, Pending>()
let worker: Worker | undefined
let nextId = 0

/** Runs in a worker: the first transform of a full recording takes longer than one frame. */
export function requestAnalysis(request: AnalysisRequest): Promise<Analysis> {
  worker ??= startWorker()
  const id = nextId++
  const analysis = new Promise<Analysis>((resolve, reject) => pending.set(id, { resolve, reject }))
  worker.postMessage({ id, request: { ...request, samples: request.samples.slice() } })
  return analysis
}

function startWorker() {
  const created = new Worker(new URL('./analyze.worker.ts', import.meta.url), { type: 'module' })
  created.onmessage = ({ data }: MessageEvent<{ id: number; analysis: Analysis }>) => {
    pending.get(data.id)?.resolve(data.analysis)
    pending.delete(data.id)
  }
  created.onerror = (event) => {
    const error = new Error(
      `The calculation failed: ${event.message || 'the worker did not start'}`,
    )
    for (const { reject } of pending.values()) reject(error)
    pending.clear()
    worker = undefined
  }
  return created
}
