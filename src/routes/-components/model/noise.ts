/** Adds repeatable Gaussian noise. level is the noise RMS as a share of the window's AC RMS. */
export function addNoise(window: Float32Array, level: number): Float32Array {
  if (level === 0) return window
  const mean = window.reduce((sum, value) => sum + value, 0) / window.length
  const variance = window.reduce((sum, value) => sum + (value - mean) ** 2, 0) / window.length
  const amplitude = level * Math.sqrt(variance)
  const random = seededRandom(1)
  return window.map((value) => {
    const radius = Math.sqrt(-2 * Math.log(1 - random()))
    return value + amplitude * radius * Math.cos(2 * Math.PI * random())
  })
}

/** mulberry32: the same seed gives the same noise on every visit. */
function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}
