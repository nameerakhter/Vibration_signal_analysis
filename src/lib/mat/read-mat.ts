import { unzlibSync } from 'fflate'

export type MatVariable = { name: string; dimensions: number[]; data: Float64Array }

/** The message is written for the person who opened the file: the problem, then the fix. */
export class SignalFileError extends Error {}

const HEADER_BYTES = 128
const MATRIX = 14
const COMPRESSED = 15
const COMPLEX_FLAG = 0x0800
const FIRST_NUMERIC_CLASS = 6
const LAST_NUMERIC_CLASS = 15

const TRUNCATED = 'The file ends before its data does. Download or copy it again.'

/** Reads the real numeric matrices of a MATLAB level 5 file. Other variables are skipped. */
export function readMat(buffer: ArrayBuffer): MatVariable[] {
  const bytes = new Uint8Array(buffer)
  const littleEndian = readHeader(bytes)
  const variables: MatVariable[] = []
  for (const element of elements(bytes, HEADER_BYTES, littleEndian)) {
    const matrix =
      element.type === COMPRESSED ? inflateElement(element.bytes, littleEndian) : element
    if (matrix?.type !== MATRIX) continue
    const variable = readMatrix(matrix.bytes, littleEndian)
    if (variable) variables.push(variable)
  }
  return variables
}

function readHeader(bytes: Uint8Array): boolean {
  const text = new TextDecoder('latin1').decode(bytes.subarray(0, 116))
  if (text.startsWith('MATLAB 7.3') || text.startsWith('\x89HDF')) {
    throw new SignalFileError(
      'This is a MATLAB 7.3 file, which uses HDF5. In MATLAB, save it again with the -v7 option.',
    )
  }
  const mark = String.fromCharCode(...bytes.subarray(126, 128))
  if (mark === 'IM' || mark === 'MI') return mark === 'IM'
  if (bytes.length >= 20 && bytes.subarray(0, 4).includes(0)) {
    throw new SignalFileError(
      'This looks like a MATLAB level 4 file. In MATLAB, save it again with the -v7 option.',
    )
  }
  throw new SignalFileError(
    'This is not a MATLAB file. Open a .mat file saved with the -v6 or -v7 option.',
  )
}

type Element = { type: number; bytes: Uint8Array }

function* elements(bytes: Uint8Array, start: number, littleEndian: boolean): Generator<Element> {
  const view = viewOf(bytes)
  let offset = start
  while (offset + 8 <= bytes.length) {
    const tag = view.getUint32(offset, littleEndian)
    const smallSize = tag >>> 16
    const size = smallSize || view.getUint32(offset + 4, littleEndian)
    const from = offset + (smallSize ? 4 : 8)
    if (from + size > bytes.length) throw new SignalFileError(TRUNCATED)
    const type = smallSize ? tag & 0xffff : tag
    yield { type, bytes: bytes.subarray(from, from + size) }
    if (smallSize) offset += 8
    else offset = from + (type === COMPRESSED ? size : Math.ceil(size / 8) * 8)
  }
}

function inflateElement(bytes: Uint8Array, littleEndian: boolean): Element | undefined {
  let inflated: Uint8Array | undefined
  try {
    inflated = unzlibSync(bytes)
  } catch {
    inflated = undefined
  }
  if (!inflated || adler32(inflated) !== viewOf(bytes).getUint32(bytes.length - 4)) {
    throw new SignalFileError(
      'A compressed variable in the file is damaged. Download or copy the file again.',
    )
  }
  return elements(inflated, 0, littleEndian).next().value ?? undefined
}

/** fflate does not compare the zlib checksum, so damaged data would pass as a signal. */
function adler32(bytes: Uint8Array) {
  let a = 1
  let b = 0
  for (let i = 0; i < bytes.length; i++) {
    a = (a + bytes[i]) % 65521
    b = (b + a) % 65521
  }
  return ((b << 16) | a) >>> 0
}

function readMatrix(bytes: Uint8Array, littleEndian: boolean): MatVariable | undefined {
  const [flags, dimensions, name, real] = elements(bytes, 0, littleEndian)
  if (!flags || !dimensions || !name || !real) return undefined
  const flagWord = viewOf(flags.bytes).getUint32(0, littleEndian)
  const arrayClass = flagWord & 0xff
  if (arrayClass < FIRST_NUMERIC_CLASS || arrayClass > LAST_NUMERIC_CLASS) return undefined
  if (flagWord & COMPLEX_FLAG) return undefined
  return {
    name: new TextDecoder('latin1').decode(name.bytes),
    dimensions: [...readNumbers(dimensions, littleEndian)],
    data: readNumbers(real, littleEndian),
  }
}

type Reader = { size: number; read: (view: DataView, at: number, little: boolean) => number }

const READERS: Record<number, Reader> = {
  1: { size: 1, read: (view, at) => view.getInt8(at) },
  2: { size: 1, read: (view, at) => view.getUint8(at) },
  3: { size: 2, read: (view, at, little) => view.getInt16(at, little) },
  4: { size: 2, read: (view, at, little) => view.getUint16(at, little) },
  5: { size: 4, read: (view, at, little) => view.getInt32(at, little) },
  6: { size: 4, read: (view, at, little) => view.getUint32(at, little) },
  7: { size: 4, read: (view, at, little) => view.getFloat32(at, little) },
  9: { size: 8, read: (view, at, little) => view.getFloat64(at, little) },
  12: { size: 8, read: (view, at, little) => Number(view.getBigInt64(at, little)) },
  13: { size: 8, read: (view, at, little) => Number(view.getBigUint64(at, little)) },
}

function readNumbers({ type, bytes }: Element, littleEndian: boolean): Float64Array {
  const reader = READERS[type]
  if (!reader) {
    throw new SignalFileError(
      `The file holds a data type this reader does not know (${type}). Save it again with the -v7 option.`,
    )
  }
  const view = viewOf(bytes)
  const values = new Float64Array(Math.floor(bytes.length / reader.size))
  for (let i = 0; i < values.length; i++)
    values[i] = reader.read(view, i * reader.size, littleEndian)
  return values
}

function viewOf(bytes: Uint8Array) {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
}
