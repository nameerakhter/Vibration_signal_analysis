export type Samples = Float32Array | Float64Array
export type Complex = { re: Float64Array; im: Float64Array }

/** Bins 0 to floor(n / 2) of the DFT of a real signal, for any length. No zero padding. */
export function realFft(x: Samples): Complex {
  const n = x.length
  if (n % 2 === 1 || n < 4) return oddRealFft(x)

  const half = n / 2
  const z = { re: new Float64Array(half), im: new Float64Array(half) }
  for (let i = 0; i < half; i++) {
    z.re[i] = x[2 * i]
    z.im[i] = x[2 * i + 1]
  }
  fft(z)

  const re = new Float64Array(half + 1)
  const im = new Float64Array(half + 1)
  for (let k = 0; k <= half; k++) {
    const a = k % half
    const b = (half - k) % half
    const evenRe = (z.re[a] + z.re[b]) / 2
    const evenIm = (z.im[a] - z.im[b]) / 2
    const oddRe = (z.im[a] + z.im[b]) / 2
    const oddIm = (z.re[b] - z.re[a]) / 2
    const cos = Math.cos((2 * Math.PI * k) / n)
    const sin = -Math.sin((2 * Math.PI * k) / n)
    re[k] = evenRe + cos * oddRe - sin * oddIm
    im[k] = evenIm + cos * oddIm + sin * oddRe
  }
  return { re, im }
}

/** Forward DFT in place, for any length. */
export function fft(z: Complex) {
  if (isPowerOfTwo(z.re.length)) radix2(z)
  else bluestein(z)
}

/** Inverse DFT in place, scaled by 1 / n. */
export function inverseFft(z: Complex) {
  fft({ re: z.im, im: z.re })
  const n = z.re.length
  for (let i = 0; i < n; i++) {
    z.re[i] /= n
    z.im[i] /= n
  }
}

export function nextPowerOfTwo(n: number) {
  return 2 ** Math.ceil(Math.log2(n))
}

function isPowerOfTwo(n: number) {
  return (n & (n - 1)) === 0
}

function oddRealFft(x: Samples): Complex {
  const z = { re: Float64Array.from(x), im: new Float64Array(x.length) }
  fft(z)
  const bins = Math.floor(x.length / 2) + 1
  return { re: z.re.slice(0, bins), im: z.im.slice(0, bins) }
}

const twiddles = new Map<number, { cos: Float64Array; sin: Float64Array }>()

function twiddlesFor(n: number) {
  const cached = twiddles.get(n)
  if (cached) return cached
  const cos = new Float64Array(n / 2)
  const sin = new Float64Array(n / 2)
  for (let i = 0; i < n / 2; i++) {
    cos[i] = Math.cos((2 * Math.PI * i) / n)
    sin[i] = -Math.sin((2 * Math.PI * i) / n)
  }
  twiddles.set(n, { cos, sin })
  return { cos, sin }
}

function radix2({ re, im }: Complex) {
  const n = re.length
  if (n < 2) return
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      const swapRe = re[i]
      const swapIm = im[i]
      re[i] = re[j]
      im[i] = im[j]
      re[j] = swapRe
      im[j] = swapIm
    }
  }
  const { cos, sin } = twiddlesFor(n)
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2
    const stride = n / size
    for (let block = 0; block < n; block += size) {
      for (let i = 0; i < half; i++) {
        const a = block + i
        const b = a + half
        const wRe = cos[i * stride]
        const wIm = sin[i * stride]
        const tRe = re[b] * wRe - im[b] * wIm
        const tIm = re[b] * wIm + im[b] * wRe
        re[b] = re[a] - tRe
        im[b] = im[a] - tIm
        re[a] += tRe
        im[a] += tIm
      }
    }
  }
}

type Chirp = { n: number; cos: Float64Array; sin: Float64Array; kernel: Complex }

let lastChirp: Chirp | undefined

function chirpFor(n: number): Chirp {
  if (lastChirp?.n === n) return lastChirp
  const size = nextPowerOfTwo(2 * n - 1)
  const cos = new Float64Array(n)
  const sin = new Float64Array(n)
  const kernel = { re: new Float64Array(size), im: new Float64Array(size) }
  for (let i = 0; i < n; i++) {
    const angle = (Math.PI * ((i * i) % (2 * n))) / n
    cos[i] = Math.cos(angle)
    sin[i] = Math.sin(angle)
    kernel.re[i] = cos[i]
    kernel.im[i] = sin[i]
    if (i > 0) {
      kernel.re[size - i] = cos[i]
      kernel.im[size - i] = sin[i]
    }
  }
  radix2(kernel)
  lastChirp = { n, cos, sin, kernel }
  return lastChirp
}

/** Writes a DFT of any length as a convolution. The result is exact, not zero padded. */
function bluestein({ re, im }: Complex) {
  const n = re.length
  const { cos, sin, kernel } = chirpFor(n)
  const size = kernel.re.length
  const work = { re: new Float64Array(size), im: new Float64Array(size) }
  for (let i = 0; i < n; i++) {
    work.re[i] = re[i] * cos[i] + im[i] * sin[i]
    work.im[i] = im[i] * cos[i] - re[i] * sin[i]
  }
  radix2(work)
  for (let i = 0; i < size; i++) {
    const product = work.re[i] * kernel.re[i] - work.im[i] * kernel.im[i]
    work.im[i] = work.re[i] * kernel.im[i] + work.im[i] * kernel.re[i]
    work.re[i] = product
  }
  inverseFft(work)
  for (let i = 0; i < n; i++) {
    re[i] = work.re[i] * cos[i] + work.im[i] * sin[i]
    im[i] = work.im[i] * cos[i] - work.re[i] * sin[i]
  }
}
