import { z } from 'zod'

export const VIEWS = {
  time: 'Time signal',
  spectrum: 'Amplitude spectrum',
  envelope: 'Envelope spectrum',
  spectrogram: 'Spectrogram',
  segments: 'Segment spectra',
} as const

export type View = keyof typeof VIEWS

/** `rec` holds this value when the signal comes from a file on the reader's computer. */
export const LOCAL_FILE = 'file'
export const MIN_SAMPLES = 64
/** Longest range for one analysis; it keeps memory use reasonable. */
export const MAX_SAMPLES = 2_000_000
export const MAX_SEGMENTS = 100
export const MAX_HARMONICS = 10
export const FILE_SAMPLING_RATES = [12_000, 48_000] as const

const markerSchema = z.enum(['shaft', 'outer', 'inner', 'ball', 'cage'])
export type MarkerKind = z.infer<typeof markerSchema>

export const SEARCH_DEFAULTS = {
  rec: 'outer-0',
  view: 'spectrum',
  start: 0,
  scale: 'raw',
  win: 'hann',
  lo: 2000,
  hi: 5000,
  segments: 10,
  marks: ['outer', 'inner', 'ball'] as MarkerKind[],
  harmonics: 3,
  fs: 12_000,
} as const

const integer = (min: number, max = Number.MAX_SAFE_INTEGER) => z.number().int().min(min).max(max)
const D = SEARCH_DEFAULTS

/** Every field falls back on its own, so that a damaged link still opens. */
export const searchSchema = z.object({
  rec: z.string().default(D.rec).catch(D.rec),
  /** Second recording, for comparison. */
  vs: z.string().optional().catch(undefined),
  view: z
    .enum(['time', 'spectrum', 'envelope', 'spectrogram', 'segments'])
    .default(D.view)
    .catch(D.view),
  /** First sample and number of samples. No count means up to the end. */
  start: integer(0).default(D.start).catch(D.start),
  count: integer(MIN_SAMPLES).optional().catch(undefined),
  scale: z.enum(['raw', 'normalized']).default(D.scale).catch(D.scale),
  win: z.enum(['hann', 'none']).default(D.win).catch(D.win),
  /** Envelope band in Hz. */
  lo: z.number().min(0).default(D.lo).catch(D.lo),
  hi: z.number().positive().default(D.hi).catch(D.hi),
  segments: integer(1, MAX_SEGMENTS).default(D.segments).catch(D.segments),
  /** Open segment, counted from 1. */
  segment: integer(1, MAX_SEGMENTS).optional().catch(undefined),
  marks: z.array(markerSchema).default(D.marks).catch(D.marks),
  harmonics: integer(1, MAX_HARMONICS).default(D.harmonics).catch(D.harmonics),
  /** Typed shaft speed. Wins over the speed in the file. */
  rpm: z.number().positive().max(100_000).optional().catch(undefined),
  /** Variable and sampling rate of a local file. */
  channel: z.string().optional().catch(undefined),
  fs: z.literal(FILE_SAMPLING_RATES).default(D.fs).catch(D.fs),
  /** Zoom on the horizontal axis, in its unit. */
  from: z.number().optional().catch(undefined),
  to: z.number().optional().catch(undefined),
})

export type Search = z.output<typeof searchSchema>
