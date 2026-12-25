import type { PlotImage } from '@/components/signal-plot'
import type { Spectrogram } from '@/lib/dsp/spectrogram'

/** Depth of the color scale below the loudest cell. */
export const DYNAMIC_RANGE = 60

/** Share of the ramp from the sheet to the trace color; the lightness steps stay even across it. */
const KNEE = 0.76

/** One hue from quiet (paper) to loud (dark). Position is 0 to 1. */
export function rampColor(position: number) {
  return position <= KNEE
    ? `color-mix(in oklab, var(--color-trace) ${(position / KNEE) * 100}%, var(--color-sheet))`
    : `color-mix(in oklab, var(--color-ink) ${((position - KNEE) / (1 - KNEE)) * 60}%, var(--color-trace))`
}

export function loudestLevel({ levels }: Spectrogram) {
  let loudest = -Infinity
  for (const level of levels) loudest = Math.max(loudest, level)
  return loudest
}

export function spectrogramImage(
  { levels, frames, bins, timeStep, frequencyStep }: Spectrogram,
  start: number,
  top: number,
): PlotImage {
  const source = document.createElement('canvas')
  source.width = frames
  source.height = bins
  const context = source.getContext('2d')
  const colors = rampPixels()
  if (context && colors) {
    const image = context.createImageData(frames, bins)
    const pixels = new Uint32Array(image.data.buffer)
    for (let frame = 0; frame < frames; frame++) {
      for (let bin = 0; bin < bins; bin++) {
        const position = 1 + (levels[frame * bins + bin] - top) / DYNAMIC_RANGE
        const color = colors[Math.round(Math.min(1, Math.max(0, position)) * 255)]
        pixels[(bins - 1 - bin) * frames + frame] = color
      }
    }
    context.putImageData(image, 0, 0)
  }
  const firstEdge = start + timeStep / 2
  return {
    source,
    xRange: [firstEdge, firstEdge + frames * timeStep],
    yRange: [-frequencyStep / 2, (bins - 0.5) * frequencyStep],
  }
}

function rampPixels() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 1
  const context = canvas.getContext('2d')
  if (!context) return undefined
  const styles = getComputedStyle(document.documentElement)
  for (let i = 0; i < 256; i++) {
    context.fillStyle = rampColor(i / 255).replaceAll(/var\((.+?)\)/g, (_, token: string) =>
      styles.getPropertyValue(token).trim(),
    )
    context.fillRect(i, 0, 1, 1)
  }
  return new Uint32Array(context.getImageData(0, 0, 256, 1).data.buffer)
}
