import { CONDITIONS, SAMPLING_RATE } from '@/lib/bearing'
import type { Samples } from '@/lib/dsp/fft'
import type { SignalFile } from '@/lib/mat/signal-file'
import type { Recording } from '@/lib/recordings'

import { MAX_SAMPLES, MIN_SAMPLES, SEARCH_DEFAULTS, type Search } from './search'

/**
 * CWRU gives no rate for the normal files (97 to 100). At 48 kHz the mains line that the other
 * files show at 360 Hz is at 360 Hz here too, and the shaft line agrees with the RPM.
 */
const NORMAL_SAMPLING_RATE = 48_000

export type Source = {
  /** For file names. */
  id: string
  title: string
  detail: string
  samples: Samples
  fs: number
  unit: string
  rpm?: number
  rpmNote: string
  /** True for a rate that the data shows but its publisher does not state. */
  isRateInferred: boolean
}

export function recordingTitle({ condition, load }: Recording) {
  return `${CONDITIONS[condition].label}, ${load} hp`
}

export function bundledSource(recording: Recording, samples: Samples, typedRpm?: number): Source {
  const { id, cwruFile, rpm, rpmSource } = recording
  const fileNote =
    rpmSource === 'recorded' ? 'From the file' : 'Nominal for this load; not in the file'
  return {
    id,
    title: recordingTitle(recording),
    detail: `CWRU file ${cwruFile}, drive end`,
    samples,
    fs: recording.condition === 'normal' ? NORMAL_SAMPLING_RATE : SAMPLING_RATE,
    unit: 'g',
    rpm: typedRpm ?? rpm,
    rpmNote: typedRpm ? 'Typed by you' : fileNote,
    isRateInferred: recording.condition === 'normal',
  }
}

export function fileSource(file: SignalFile, search: Search): Source {
  const channel = fileChannel(file, search)
  const rpm = search.rpm ?? channel.rpm
  return {
    id: channel.name,
    title: file.name,
    detail: `${channel.name}, ${channel.position.toLowerCase()}`,
    samples: channel.samples,
    fs: search.fs,
    unit: channel.unit ?? 'file units',
    rpm,
    rpmNote: search.rpm
      ? 'Typed by you'
      : rpm
        ? 'From the file'
        : 'The file has no RPM. Type the shaft speed to place the markers.',
    isRateInferred: false,
  }
}

/** First guess for a CWRU file; the reader can change it. Other files keep the current rate. */
export function likelySamplingRate(
  { defaultChannel }: SignalFile,
  current: Search['fs'],
): Search['fs'] {
  if (!/^X\d+_/.test(defaultChannel)) return current
  return /^X(097|098|099|100)_/.test(defaultChannel) ? NORMAL_SAMPLING_RATE : SAMPLING_RATE
}

export function fileChannel(file: SignalFile, { channel }: Search) {
  return (
    file.channels.find((item) => item.name === channel) ??
    file.channels.find((item) => item.name === file.defaultChannel) ??
    file.channels[0]
  )
}

/** The part of the signal under study, moved inside the signal when the link asks for more. */
export function selectedRange(length: number, { start, count }: Pick<Search, 'start' | 'count'>) {
  const first = Math.min(start, Math.max(0, length - MIN_SAMPLES))
  return { start: first, count: Math.min(count ?? length, length - first, MAX_SAMPLES) }
}

/** The band inside the sampled range. A band that is empty there becomes the default one. */
export function envelopeBand({ lo, hi }: Pick<Search, 'lo' | 'hi'>, fs: number) {
  const top = Math.min(hi, fs / 2)
  return lo < top ? { lo, hi: top } : { lo: SEARCH_DEFAULTS.lo, hi: SEARCH_DEFAULTS.hi }
}
