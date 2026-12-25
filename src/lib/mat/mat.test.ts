import { existsSync, readFileSync } from 'node:fs'

import { describe, expect, test } from 'vite-plus/test'

import { readMat } from './read-mat'
import { csvChannel, matChannels, readSignalFile } from './signal-file'

/** Set CWRU_DIR to a folder with the original CWRU files to run the reader against them. */
const CWRU_DIR = process.env.CWRU_DIR ?? ''

describe('readMat', () => {
  test.each(['compressed', 'plain'])('reads the numeric variables of a %s file', (name) => {
    const variables = readMat(fixture(name))
    expect(variables.map((variable) => variable.name)).toEqual([
      'X001_DE_time',
      'X001_FE_time',
      'X001RPM',
      'X002_DE_time',
    ])
    expect(variables[0].dimensions).toEqual([100, 1])
    expect(variables[0].data[3]).toBeCloseTo(0.5, 12)
    expect(variables[1].data[99]).toBe(99)
    expect(variables[2].data[0]).toBe(1797)
    expect(variables[3].data[42]).toBe(42)
  })

  test('reads big-endian files', () => {
    const [variable] = readMat(bigEndianMat('x', [1.5, -2]))
    expect(variable).toEqual({ name: 'x', dimensions: [2, 1], data: Float64Array.of(1.5, -2) })
  })

  test('names the problem for files it cannot read', () => {
    expect(() => readMat(fixture('level4'))).toThrow('level 4')
    expect(() => readMat(textBuffer('MATLAB 7.3 MAT-file'.padEnd(200)))).toThrow('7.3')
    expect(() => readMat(textBuffer('a,b,c'.padEnd(200)))).toThrow('not a MATLAB file')
    expect(() => readMat(fixture('plain').slice(0, 600))).toThrow('ends before')
    const damaged = new Uint8Array(fixture('compressed'))
    damaged[300] ^= 0x10
    expect(() => readMat(damaged.buffer)).toThrow('damaged')
  })
})

describe('channels', () => {
  test('each recording gets its own RPM, or none', () => {
    const channels = matChannels(readMat(fixture('compressed')))
    expect(channels.map(({ name, position, rpm }) => [name, position, rpm])).toEqual([
      ['X001_DE_time', 'Drive end', 1797],
      ['X001_FE_time', 'Fan end', 1797],
      ['X002_DE_time', 'Drive end', undefined],
    ])
  })

  test('the file number picks the recording', async () => {
    const file = new File([fixture('plain')], '2.mat')
    expect((await readSignalFile(file)).defaultChannel).toBe('X002_DE_time')
  })

  test('csv: a header is allowed, a second column is not', () => {
    const rows = Array.from({ length: 64 }, (_, i) => i / 2)
    expect(csvChannel(`g\n${rows.join('\n')}\n`).samples[3]).toBe(1.5)
    expect(() => csvChannel('1,2\n3,4')).toThrow('Line 2 has more than one column')
    expect(() => csvChannel('1\nabc')).toThrow('Line 2 is not a number')
    expect(() => csvChannel('1\n2')).toThrow('2 samples')
  })
})

describe.runIf(existsSync(CWRU_DIR))('original CWRU files', () => {
  test('99.mat holds two recordings and no RPM', async () => {
    const file = new File([toBuffer(readFileSync(`${CWRU_DIR}/99.mat`))], '99.mat')
    const { channels, defaultChannel } = await readSignalFile(file)
    expect(channels.map((channel) => channel.name)).toEqual([
      'X098_DE_time',
      'X098_FE_time',
      'X099_DE_time',
      'X099_FE_time',
    ])
    expect(channels[2].dimensions).toEqual([485_063, 1])
    expect(channels[2].rpm).toBeUndefined()
    expect(defaultChannel).toBe('X099_DE_time')
  })

  test.each([
    ['131', 'outer-1'],
    ['105', 'inner-0'],
    ['118', 'ball-0'],
    ['130', 'outer-0'],
  ])('%s.mat equals the bundled recording %s', (number, id) => {
    const channels = matChannels(readMat(toBuffer(readFileSync(`${CWRU_DIR}/${number}.mat`))))
    const bundled = new Float32Array(toBuffer(readFileSync(`public/data/recordings/${id}.f32`)))
    expect(Float32Array.from(channels[0].samples.subarray(0, bundled.length))).toEqual(bundled)
  })
})

function toBuffer(file: Uint8Array): ArrayBuffer {
  return new Uint8Array(file).buffer
}

function fixture(name: string) {
  return toBuffer(readFileSync(`src/lib/mat/fixtures/${name}.mat`))
}

function textBuffer(text: string) {
  return toBuffer(new TextEncoder().encode(text))
}

function bigEndianMat(name: string, values: number[]) {
  const body = 16 + 16 + 8 + 8 + values.length * 8
  const view = new DataView(new ArrayBuffer(128 + 8 + body))
  view.setUint16(124, 0x0100)
  view.setUint16(126, 0x4d49)
  const words = [14, body, 6, 8, 6, 0, 5, 8, values.length, 1, (name.length << 16) | 1]
  words.forEach((word, i) => view.setUint32(128 + i * 4, word))
  view.setUint8(172, name.charCodeAt(0))
  view.setUint32(176, 9)
  view.setUint32(180, values.length * 8)
  values.forEach((value, i) => view.setFloat64(184 + i * 8, value))
  return view.buffer
}
