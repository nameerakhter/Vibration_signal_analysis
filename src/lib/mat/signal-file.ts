import { readMat, SignalFileError, type MatVariable } from './read-mat'

export type FileChannel = {
  /** Variable name in the file. */
  name: string
  position: string
  dimensions: number[]
  samples: Float64Array
  rpm?: number
  /** Known only for CWRU variables. */
  unit?: 'g'
}

export type SignalFile = { name: string; channels: FileChannel[]; defaultChannel: string }

const POSITIONS = { DE: 'Drive end', FE: 'Fan end', BA: 'Base plate' }
const MIN_SAMPLES = 64
const MAX_MEGABYTES = 200

export async function readSignalFile(file: File): Promise<SignalFile> {
  if (file.size > MAX_MEGABYTES * 1e6) {
    throw new SignalFileError(
      `The file has ${Math.round(file.size / 1e6)} MB; the limit is ${MAX_MEGABYTES} MB. Save a shorter recording.`,
    )
  }
  const isCsv = /\.(csv|txt)$/i.test(file.name)
  const channels = isCsv
    ? [csvChannel(await file.text())]
    : matChannels(readMat(await file.arrayBuffer()))
  for (const channel of channels) {
    const bad = channel.samples.findIndex((value) => !Number.isFinite(value))
    if (bad >= 0) {
      throw new SignalFileError(
        `${channel.name} has no valid number at sample ${bad + 1}. Repair or remove that sample.`,
      )
    }
  }
  return { name: file.name, channels, defaultChannel: pickDefault(channels, file.name) }
}

/** CWRU acceleration variables, or every numeric vector when the file has no CWRU names. */
export function matChannels(variables: MatVariable[]): FileChannel[] {
  const speeds = variables.filter((variable) => /RPM$/i.test(variable.name))
  const vectors = variables.filter(
    ({ dimensions, data }) => data.length >= MIN_SAMPLES && Math.max(...dimensions) === data.length,
  )
  const cwru = vectors.flatMap(({ name, dimensions, data }) => {
    const match = /^(.*)_(DE|FE|BA)_time$/.exec(name)
    if (!match) return []
    const position = POSITIONS[match[2] as keyof typeof POSITIONS]
    const rpm = speeds.find((speed) => speed.name.startsWith(match[1]))?.data[0]
    return [{ name, position, dimensions, samples: data, rpm, unit: 'g' as const }]
  })
  if (cwru.length > 0) return cwru
  if (vectors.length === 0) {
    throw new SignalFileError(
      `The file has no signal: no numeric vector of ${MIN_SAMPLES} samples or more. Open a file with a variable such as X097_DE_time.`,
    )
  }
  return vectors.map(({ name, dimensions, data }) => ({
    name,
    position: 'Vector',
    dimensions,
    samples: data,
    rpm: speeds[0]?.data[0],
  }))
}

export function csvChannel(text: string): FileChannel {
  const lines = text.trim().split(/\r?\n/)
  const hasHeader = Number.isNaN(Number(lines[0]))
  const rows = hasHeader ? lines.slice(1) : lines
  const samples = new Float64Array(rows.length)
  for (const [i, row] of rows.entries()) {
    const value = row.trim() === '' ? NaN : Number(row)
    if (Number.isNaN(value)) {
      const problem = /[,;\t]/.test(row) ? 'has more than one column' : 'is not a number'
      throw new SignalFileError(
        `Line ${i + (hasHeader ? 2 : 1)} ${problem}. Save one column of numbers, with a point as the decimal mark.`,
      )
    }
    samples[i] = value
  }
  if (samples.length < MIN_SAMPLES) {
    throw new SignalFileError(
      `The file has ${samples.length} samples. Open one with ${MIN_SAMPLES} or more.`,
    )
  }
  return { name: 'Column 1', position: 'Vector', dimensions: [samples.length, 1], samples }
}

/** 99.mat also holds the recording of 98.mat, so the number in the file name decides. */
function pickDefault(channels: FileChannel[], fileName: string) {
  const number = /\d+/.exec(fileName)?.[0].padStart(3, '0')
  const own = channels.find((channel) => channel.name.startsWith(`X${number}_`))
  return (own ?? channels[0]).name
}
