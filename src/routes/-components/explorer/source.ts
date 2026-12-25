import { CONDITIONS, SAMPLING_RATE } from '@/lib/bearing'
import type { Samples } from '@/lib/dsp/fft'
import type { SignalFile } from '@/lib/mat/signal-file'
import type { Recording } from '@/lib/recordings'

import { MAX_SAMPLES, MIN_SAMPLES, SEARCH_DEFAULTS, type Search } from './search'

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
  /** Rate of the original file, when the samples here were resampled from it. */
  resampledFrom?: number
}

export function recordingTitle({ condition, load }: Recording) {
  return `${CONDITIONS[condition].label}, ${load} hp`
}

export function bundledSource(recording: Recording, samples: Samples, typedRpm?: number): Source {
  const { id, cwruFile, rpm, rpmSource, sourceRate } = recording
  const fileNote =
    rpmSource === 'recorded' ? 'From the file' : 'Nominal for this load; not in the file'
  return {
    id,
    title: recordingTitle(recording),
    detail: `CWRU file ${cwruFile}, drive end`,
    samples,
    fs: SAMPLING_RATE,
    unit: 'g',
    rpm: typedRpm ?? rpm,
    rpmNote: typedRpm ? 'Typed by you' : fileNote,
    resampledFrom: sourceRate === SAMPLING_RATE ? undefined : sourceRate,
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
  }
}

/** CWRU gives no rate for its normal files (97 to 100). Their mains and shaft lines fit 48 kHz. */
export function isNormalFile({ channels }: SignalFile) {
  return channels.every((channel) => /^X(097|098|099|100)_/.test(channel.name))
}

/** First guess for a CWRU file; the reader can change it. Other files keep the current rate. */
export function likelySamplingRate(file: SignalFile, current: Search['fs']): Search['fs'] {
  if (isNormalFile(file)) return 48_000
  return /^X\d+_/.test(file.defaultChannel) ? SAMPLING_RATE : current
}

export function fileChannel(file: SignalFile, { channel }: Search) {
  return (
    file.channels.find((item) => item.name === channel) ??
    file.channels.find((item) => item.name === file.defaultChannel) ??
    file.channels[0]
  )
}

/** The part of the signal under study. A start past the end moves back, so that the count still fits. */
export function selectedRange(length: number, { start, count }: Pick<Search, 'start' | 'count'>) {
  const isInside = start <= length - MIN_SAMPLES
  const first = isInside ? start : Math.max(0, length - (count ?? length))
  return { start: first, count: Math.min(count ?? length, length - first, MAX_SAMPLES) }
}

/** The band inside the sampled range. A band that is empty there becomes the default one. */
export function envelopeBand({ lo, hi }: Pick<Search, 'lo' | 'hi'>, fs: number) {
  const top = Math.min(hi, fs / 2)
  return lo < top ? { lo, hi: top } : { lo: SEARCH_DEFAULTS.lo, hi: SEARCH_DEFAULTS.hi }
}
