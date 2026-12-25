import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

import { envelopePerPixel, extent, formatTick, ticks, type PlotRange } from './scale'

export type { PlotRange }

/** Evenly spaced samples: x[i] = start + i * step. Color accepts CSS variables. */
export type PlotSeries = { y: ArrayLike<number>; start?: number; step: number; color: string }
export type PlotMarker = { x: number; label: string; color: string }

type SignalPlotProps = {
  series: PlotSeries[]
  xRange: PlotRange
  /** Omit to fit the visible data. */
  yRange?: PlotRange
  xLabel: string
  yLabel: string
  /** Text alternative for the canvas. */
  description: string
  markers?: PlotMarker[]
  /** When set, a horizontal drag selects a range. Double-click calls onReset. */
  onSelectRange?: (range: PlotRange) => void
  onReset?: () => void
  /** Sets the height, for example "h-80". */
  className?: string
}

const PAD = { top: 22, right: 12, bottom: 40, left: 60 }

function SignalPlot({
  series,
  xRange,
  yRange,
  xLabel,
  yLabel,
  description,
  markers = [],
  onSelectRange,
  onReset,
  className,
}: SignalPlotProps) {
  const wrapper = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [pointer, setPointer] = useState<number | null>(null)
  const [dragStart, setDragStart] = useState<number | null>(null)

  const plotWidth = Math.max(0, size.width - PAD.left - PAD.right)
  const plotHeight = Math.max(0, size.height - PAD.top - PAD.bottom)
  const toX = (px: number) => xRange[0] + ((px - PAD.left) / plotWidth) * (xRange[1] - xRange[0])
  const yView = yRange ?? fitY(series, xRange)

  useEffect(function trackSize() {
    const element = wrapper.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(function drawPlot() {
    const element = canvas.current
    const context = element?.getContext('2d')
    if (!element || !context || plotWidth <= 0 || plotHeight <= 0) return
    const ratio = window.devicePixelRatio || 1
    element.width = Math.round(size.width * ratio)
    element.height = Math.round(size.height * ratio)
    context.scale(ratio, ratio)
    draw(context, { series, markers, xRange, yRange: yView, xLabel, yLabel, plotWidth, plotHeight })
  })

  const clampToPlot = (event: React.PointerEvent) => {
    const left = event.currentTarget.getBoundingClientRect().left
    return Math.min(PAD.left + plotWidth, Math.max(PAD.left, event.clientX - left))
  }

  const finishDrag = () => {
    if (dragStart !== null && pointer !== null && Math.abs(pointer - dragStart) > 6) {
      onSelectRange?.([toX(Math.min(pointer, dragStart)), toX(Math.max(pointer, dragStart))])
    }
    setDragStart(null)
  }

  const hovered = pointer === null || plotWidth === 0 ? null : readValues(series, toX(pointer))

  return (
    <div ref={wrapper} className={cn('relative h-72 w-full select-none', className)}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={description}
        className={cn(
          'absolute inset-0 size-full touch-pan-y',
          onSelectRange && 'cursor-crosshair',
        )}
        onPointerMove={(event) => setPointer(clampToPlot(event))}
        onPointerLeave={() => dragStart === null && setPointer(null)}
        onPointerDown={(event) => {
          if (!onSelectRange) return
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragStart(clampToPlot(event))
        }}
        onPointerUp={finishDrag}
        onPointerCancel={() => setDragStart(null)}
        onDoubleClick={onReset}
      />
      {pointer !== null && dragStart !== null && (
        <div
          className="pointer-events-none absolute bg-ink/10"
          style={{
            left: Math.min(pointer, dragStart),
            width: Math.abs(pointer - dragStart),
            top: PAD.top,
            height: plotHeight,
          }}
        />
      )}
      {pointer !== null && hovered && (
        <>
          <div
            className="pointer-events-none absolute w-px bg-ink/50"
            style={{ left: pointer, top: PAD.top, height: plotHeight }}
          />
          <p
            className="figures pointer-events-none absolute top-0 bg-ink px-1.5 py-0.5 text-xs whitespace-nowrap text-paper"
            style={pointer > size.width / 2 ? { right: size.width - pointer } : { left: pointer }}
          >
            {formatTick(hovered.x, (xRange[1] - xRange[0]) / 50)} : {hovered.values.join('  ')}
          </p>
        </>
      )}
    </div>
  )
}

export default SignalPlot

function visibleSlice({ y, start = 0, step }: PlotSeries, xRange: PlotRange) {
  return [
    Math.max(0, Math.floor((xRange[0] - start) / step)),
    Math.min(y.length, Math.ceil((xRange[1] - start) / step) + 1),
  ] as const
}

function fitY(series: PlotSeries[], xRange: PlotRange): PlotRange {
  const ranges = series.map((item) => extent(item.y, ...visibleSlice(item, xRange)))
  const min = Math.min(...ranges.map((range) => range[0]))
  const max = Math.max(...ranges.map((range) => range[1]))
  const pad = (max - min) * 0.06 || 1
  return [min >= 0 ? 0 : min - pad, max + pad]
}

function readValues(series: PlotSeries[], x: number) {
  const values = series.flatMap(({ y, start = 0, step }) => {
    const value = y[Math.round((x - start) / step)]
    return value === undefined ? [] : [value.toPrecision(4)]
  })
  return values.length > 0 ? { x, values } : null
}

type DrawOptions = {
  series: PlotSeries[]
  markers: PlotMarker[]
  xRange: PlotRange
  yRange: PlotRange
  xLabel: string
  yLabel: string
  plotWidth: number
  plotHeight: number
}

function draw(context: CanvasRenderingContext2D, options: DrawOptions) {
  const { series, markers, xRange, yRange, xLabel, yLabel, plotWidth, plotHeight } = options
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
    context.fillText(formatTick(tick, xRange[1] - xRange[0]), px(tick), bottom + 16)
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
  for (const item of series) {
    context.strokeStyle = color(item.color)
    context.lineWidth = 1.25
    context.lineJoin = 'round'
    traceSeries(context, item, xRange, px, py, plotWidth)
  }
  for (const marker of markers) {
    context.strokeStyle = color(marker.color)
    context.lineWidth = 1
    context.setLineDash([4, 3])
    strokeLine(context, px(marker.x), PAD.top, px(marker.x), bottom)
    context.setLineDash([])
    context.fillStyle = color(marker.color)
    context.fillText(marker.label, px(marker.x) + 4, PAD.top + 12)
  }
  context.restore()

  context.strokeStyle = color('var(--color-ink)')
  context.lineWidth = 1
  strokeLine(context, PAD.left, bottom, PAD.left + plotWidth, bottom)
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
