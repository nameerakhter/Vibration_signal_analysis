import { useEffect, useRef, useState } from 'react'

import { WINDOW, type Tensor } from '@/lib/model/inference'

type ActivationMapsProps = {
  activations: Tensor[]
  /** Largest training activation per layer: the dark end of each scale. */
  scaleMax: number[]
  milliseconds: number
}

const HEIGHTS = ['h-24', 'h-32', 'h-64']

function ActivationMaps({ activations, scaleMax, milliseconds }: ActivationMapsProps) {
  return (
    <section className="mt-14">
      <h2 className="font-wide text-2xl">Three convolution layers</h2>
      <p className="mt-2 max-w-prose text-muted">
        Each row is one channel and each column is one time step, aligned with the plot above.
        Darker means a stronger response. Max pooling by 5 shortens the time axis after each layer.
        The last computation took <span className="figures">{milliseconds.toFixed(1)} ms</span> in
        this browser.
      </p>
      <div className="mt-6 grid gap-7">
        {activations.map((tensor, layer) => (
          <ActivationMap key={layer} tensor={tensor} layer={layer} max={scaleMax[layer]} />
        ))}
      </div>
    </section>
  )
}

export default ActivationMaps

type ActivationMapProps = { tensor: Tensor; layer: number; max: number }

function ActivationMap({ tensor, layer, max }: ActivationMapProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [hovered, setHovered] = useState<{ channel: number; step: number } | null>(null)
  const { channels, length, values } = tensor
  const active = countActiveChannels(tensor)

  useEffect(
    function drawActivations() {
      const context = canvas.current?.getContext('2d')
      if (!context) return
      const ink = getComputedStyle(context.canvas).getPropertyValue('--color-ink').trim()
      const [red, green, blue] = [1, 3, 5].map((at) => parseInt(ink.slice(at, at + 2), 16))
      const image = context.createImageData(length, channels)
      values.forEach((value, i) => {
        image.data.set([red, green, blue, Math.min(1, value / max) * 255], i * 4)
      })
      context.putImageData(image, 0, 0)
    },
    [channels, length, values, max],
  )

  return (
    <figure>
      <figcaption className="mb-1.5 flex flex-wrap justify-between gap-x-6 text-sm">
        <span>
          <span className="mr-3 font-semibold">Layer {layer + 1}</span>
          <span className="figures">
            {channels} × {length}
          </span>
          , {active} {active === 1 ? 'channel' : 'channels'} active
        </span>
        <span className="figures text-muted">
          {hovered
            ? `channel ${hovered.channel + 1}, step ${hovered.step + 1}: ${values[hovered.channel * length + hovered.step].toFixed(3)}`
            : `light 0, dark ${max.toFixed(3)}`}
        </span>
      </figcaption>
      <div className="pr-3 pl-[60px]">
        <canvas
          ref={canvas}
          width={length}
          height={channels}
          role="img"
          aria-label={`Layer ${layer + 1}, ${channels} channels by ${length} steps, ${active} active`}
          className={`block touch-pan-y bg-sheet [image-rendering:pixelated] ${HEIGHTS[layer]}`}
          style={{ width: `${((length * 5 ** layer) / WINDOW) * 100}%` }}
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect()
            const at = (offset: number, size: number, count: number) =>
              Math.min(count - 1, Math.max(0, Math.floor((offset / size) * count)))
            setHovered({
              channel: at(event.clientY - box.top, box.height, channels),
              step: at(event.clientX - box.left, box.width, length),
            })
          }}
          onPointerLeave={() => setHovered(null)}
        />
      </div>
    </figure>
  )
}

function countActiveChannels({ channels, length, values }: Tensor) {
  return Array.from({ length: channels }, (_, channel) =>
    values.subarray(channel * length, (channel + 1) * length).some((value) => value > 0),
  ).filter(Boolean).length
}
