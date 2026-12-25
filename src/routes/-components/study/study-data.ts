import type { Condition } from '@/lib/bearing'
import { fetchRecordings, fetchSignal, type Recording } from '@/lib/recordings'

export type StudyRecording = Recording & {
  signal: Promise<Float32Array>
  /** Changes on every load, so that error boundaries clear after a retry. */
  loadKey: string
}
export type StudyData = Record<Condition, StudyRecording>

/** The four recordings at 0 hp. Signals stay pending so the text can render first. */
export async function loadStudyData(): Promise<StudyData> {
  const recordings = await fetchRecordings()
  const loadedAt = Date.now()
  const pick = (condition: Condition): StudyRecording => {
    const recording = recordings.find((item) => item.condition === condition && item.load === 0)
    if (!recording) throw new Error(`No ${condition} recording at 0 hp`)
    return {
      ...recording,
      signal: fetchSignal(recording.id),
      loadKey: `${recording.id}-${loadedAt}`,
    }
  }
  return {
    normal: pick('normal'),
    ball: pick('ball'),
    inner: pick('inner'),
    outer: pick('outer'),
  }
}
