import { envelopePerPixel, formatTick, ticks, type PlotRange } from './scale'

/** Evenly spaced samples: x[i] = start + i * step. Color accepts CSS variables. */
export type PlotSeries = { y: ArrayLike<number>; start?: number; step: number; color: string }
export type PlotMarker = { x: number; label: string; color: string }
/** A picture under the traces, for example a spectrogram. Row 0 is the top of yRange. */
export type PlotImage = { source: CanvasImageSource; xRange: PlotRange; yRange: PlotRange }

export const PAD = { top: 22, right: 12, bottom: 40, left: 60 }

type DrawOptions = {
  series: PlotSeries[]
  markers: PlotMarker[]
  image?: PlotImage
  xRange: PlotRange
  yRange: PlotRange
  xLabel: string
  yLabel: string
  plotWidth: number
  plotHeight: number
}

export function draw(context: CanvasRenderingContext2D, options: DrawOptions) {
  const { series, markers, image, xRange, yRange, xLabel, yLabel, plotWidth, plotHeight } = options
  const styles = getComputedStyle(context.canvas)
  const color = (value: string) =>
    value.startsWith('var(') ? styles.getPropertyValue(value.slice(4, -1)).trim() : value
  const px = (x: number) => PAD.left + ((x - xRange[0]) / (xRange[1] - xRange[0])) * plotWidth
  const py = (y: number) => PAD.top + (1 - (y - yRange[0]) / (yRange[1] - yRange[0])) * plotHeight
  const bottom = PAD.top + plotHeight

  context.font = `12px ${styles.getPropertyValue('--font-mono')}`
  context.lineWidth = 1
  context.fillStyle = color('var(--color-muted)')
  context.strokeStyle = color('var(--color-grid)')

  context.textAlign = 'center'
  for (const tick of ticks(xRange, plotWidth / 90)) {
    strokeLine(context, px(tick), PAD.top, px(tick), bottom)
    const label = formatTick(tick, xRange[1] - xRange[0])
    const edge = PAD.left + plotWidth + PAD.right - context.measureText(label).width / 2
    context.fillText(label, Math.min(px(tick), edge), bottom + 16)
  }
  context.textAlign = 'right'
  for (const tick of ticks(yRange, plotHeight / 45)) {
    strokeLine(context, PAD.left, py(tick), PAD.left + plotWidth, py(tick))
    context.fillText(formatTick(tick, yRange[1] - yRange[0]), PAD.left - 8, py(tick) + 4)
  }
  context.fillText(xLabel, PAD.left + plotWidth, bottom + 34)
  context.textAlign = 'left'
  context.fillText(yLabel, 0, 12)

  context.save()
  context.beginPath()
  context.rect(PAD.left, PAD.top, plotWidth, plotHeight)
  context.clip()
  if (image) {
    const left = px(image.xRange[0])
    const top = py(image.yRange[1])
    context.imageSmoothingEnabled = false
    context.drawImage(
      image.source,
      left,
      top,
      px(image.xRange[1]) - left,
      py(image.yRange[0]) - top,
    )
  }
  for (const item of series) {
    context.strokeStyle = color(item.color)
    context.lineWidth = 1.25
    context.lineJoin = 'round'
    traceSeries(context, item, xRange, px, py, plotWidth)
  }
  drawMarkers(context, markers, px, plotWidth, bottom, color)
  context.restore()

  context.strokeStyle = color('var(--color-ink)')
  context.lineWidth = 1
  strokeLine(context, PAD.left, bottom, PAD.left + plotWidth, bottom)
}

const LABEL_LANES = 4

/** A label that would cover another one moves down a lane. Without a free lane it is left out. */
function drawMarkers(
  context: CanvasRenderingContext2D,
  markers: PlotMarker[],
  px: (x: number) => number,
  plotWidth: number,
  bottom: number,
  color: (value: string) => string,
) {
  const laneEnds = Array.from({ length: LABEL_LANES }, () => -Infinity)
  const labels: { marker: PlotMarker; left: number; top: number; width: number }[] = []
  for (const marker of markers.toSorted((a, b) => a.x - b.x)) {
    const x = px(marker.x)
    context.strokeStyle = color(marker.color)
    context.lineWidth = 1
    context.setLineDash([4, 3])
    strokeLine(context, x, PAD.top, x, bottom)
    if (x < PAD.left || x > PAD.left + plotWidth) continue
    const width = context.measureText(marker.label).width
    const fitsRight = x + 4 + width <= PAD.left + plotWidth
    const left = fitsRight ? x + 4 : x - 4 - width
    const lane = laneEnds.findIndex((end) => end < left - 4)
    if (lane < 0) continue
    laneEnds[lane] = left + width + 4
    labels.push({ marker, left, top: PAD.top + lane * 15, width })
  }
  context.setLineDash([])
  for (const { marker, left, top, width } of labels) {
    context.fillStyle = color('var(--color-paper)')
    context.fillRect(left - 2, top, width + 4, 15)
    context.fillStyle = color(marker.color)
    context.fillText(marker.label, left, top + 12)
  }
}

function strokeLine(
  context: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) {
  context.beginPath()
  context.moveTo(Math.round(x1) + 0.5, Math.round(y1) + 0.5)
  context.lineTo(Math.round(x2) + 0.5, Math.round(y2) + 0.5)
  context.stroke()
}

function traceSeries(
  context: CanvasRenderingContext2D,
  item: PlotSeries,
  xRange: PlotRange,
  px: (x: number) => number,
  py: (y: number) => number,
  plotWidth: number,
) {
  const { y, start = 0, step } = item
  const [from, to] = visibleSlice(item, xRange)
  if (to <= from) return
  const xAt = (index: number) => px(start + index * step)
  context.beginPath()
  if (to - from <= plotWidth * 2) {
    for (let i = from; i < to; i++) context.lineTo(xAt(i), py(y[i]))
  } else {
    const columns = Math.floor(plotWidth)
    const { low, high } = envelopePerPixel(y, from, to, columns)
    for (let column = 0; column < columns; column++) {
      const x = xAt(from + (column / columns) * (to - from))
      context.lineTo(x, py(low[column]))
      context.lineTo(x, py(high[column]))
    }
  }
  context.stroke()
}

export function visibleSlice({ y, start = 0, step }: PlotSeries, xRange: PlotRange) {
  return [
    Math.max(0, Math.floor((xRange[0] - start) / step)),
    Math.min(y.length, Math.ceil((xRange[1] - start) / step) + 1),
  ] as const
}
