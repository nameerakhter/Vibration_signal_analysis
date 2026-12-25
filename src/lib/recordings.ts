import { z } from 'zod'

const recordingSchema = z.object({
  id: z.string(),
  condition: z.enum(['normal', 'ball', 'inner', 'outer']),
  load: z.number(),
  cwruFile: z.number(),
  rpm: z.number(),
  /** Two CWRU files carry no RPM variable; those use the nominal speed for the load. */
  rpmSource: z.enum(['recorded', 'nominal']),
  /** Rate of the CWRU file in Hz. The 48 kHz normal files are resampled to 12 kHz here. */
  sourceRate: z.number(),
  /** Samples at 12 kHz. normal-0 is a shorter recording: 60,985 samples, about 5 s. */
  samples: z.number(),
})

export type Recording = z.infer<typeof recordingSchema>

const signals = new Map<string, Promise<Float32Array>>()

export async function fetchRecordings(): Promise<Recording[]> {
  const response = await fetch('/data/recordings/index.json')
  if (!response.ok) throw new Error(`Recording index failed to load (${response.status})`)
  return z.array(recordingSchema).parse(await response.json())
}

/** Drive-end acceleration in g, at 12 kHz: up to the first 120,000 samples. */
export function fetchSignal(id: string): Promise<Float32Array> {
  const cached = signals.get(id)
  if (cached) return cached
  const request = loadSignal(id)
  signals.set(id, request)
  request.catch(() => signals.delete(id))
  return request
}

async function loadSignal(id: string) {
  const response = await fetch(`/data/recordings/${id}.f32`)
  if (!response.ok) throw new Error(`Recording ${id} failed to load (${response.status})`)
  return new Float32Array(await response.arrayBuffer())
}
