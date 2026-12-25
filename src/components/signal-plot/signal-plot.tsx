import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

import { draw, PAD, visibleSlice, type PlotImage, type PlotMarker, type PlotSeries } from './draw'
import { extent, formatTick, type PlotRange } from './scale'

export type { PlotImage, PlotMarker, PlotRange, PlotSeries }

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
  image?: PlotImage
  /** Replaces the hover text that is read from the series. */
  readout?: (x: number, y: number) => string | null
  /** When set, a horizontal drag selects a range. Double-click calls onReset. */
  onSelectRange?: (range: PlotRange) => void
  onReset?: () => void
  /** Sets the height, for example "h-80". */
  className?: string
}

function SignalPlot({
  series,
  xRange,
  yRange,
  xLabel,
  yLabel,
  description,
  markers = [],
  image,
  readout,
  onSelectRange,
  onReset,
  className,
}: SignalPlotProps) {
  const wrapper = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [pointer, setPointer] = useState<number | null>(null)
  const [pointerY, setPointerY] = useState(0)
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
    const width = Math.round(size.width * ratio)
    const height = Math.round(size.height * ratio)
    if (element.width !== width) element.width = width
    if (element.height !== height) element.height = height
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    context.clearRect(0, 0, size.width, size.height)
    draw(context, {
      series,
      markers,
      image,
      xRange,
      yRange: yView,
      xLabel,
      yLabel,
      plotWidth,
      plotHeight,
    })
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

  const toY = (py: number) => {
    const share = Math.min(1, Math.max(0, (py - PAD.top) / plotHeight))
    return yView[1] - share * (yView[1] - yView[0])
  }
  const readPointer = (px: number) => {
    if (readout) return readout(toX(px), toY(pointerY))
    const hovered = readValues(series, toX(px))
    if (!hovered) return null
    return `${formatTick(hovered.x, (xRange[1] - xRange[0]) / 50)} : ${hovered.values.join('  ')}`
  }
  const hoverText = pointer === null || plotWidth === 0 ? null : readPointer(pointer)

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
        onPointerMove={(event) => {
          setPointer(clampToPlot(event))
          setPointerY(event.clientY - event.currentTarget.getBoundingClientRect().top)
        }}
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
      {pointer !== null && hoverText && (
        <>
          <div
            className="pointer-events-none absolute w-px bg-ink/50"
            style={{ left: pointer, top: PAD.top, height: plotHeight }}
          />
          <p
            className="figures pointer-events-none absolute top-0 bg-ink px-1.5 py-0.5 text-xs whitespace-nowrap text-paper"
            style={pointer > size.width / 2 ? { right: size.width - pointer } : { left: pointer }}
          >
            {hoverText}
          </p>
        </>
      )}
    </div>
  )
}

export default SignalPlot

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
