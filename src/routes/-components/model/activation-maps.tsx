import { useEffect, useRef, useState } from 'react'

import { WINDOW, type Tensor } from '@/lib/model/inference'

type ActivationMapsProps = {
  activations: Tensor[]
  /** Largest training activation per layer: the dark end of each scale. */
  scaleMax: number[]
  milliseconds: number
}

const HEIGHTS = ['h-24', 'h-32', 'h-40']

function ActivationMaps({ activations, scaleMax, milliseconds }: ActivationMapsProps) {
  const last = activations[2]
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
          <ActivationMap
            key={layer}
            title={`Layer ${layer + 1}`}
            tensor={tensor}
            rows={Array.from({ length: tensor.channels }, (_, channel) => channel)}
            layer={layer}
            max={scaleMax[layer]}
          />
        ))}
        <ActivationMap
          title="Layer 3, active channels only"
          tensor={last}
          rows={findActiveChannels(last)}
          layer={2}
          max={scaleMax[2]}
        />
      </div>
      <p className="mt-4 max-w-prose text-muted">
        Most channels of layer 3 are zero. One epoch of training drove them there, and most of the
        re-run networks behave the same way.
      </p>
    </section>
  )
}

export default ActivationMaps

type ActivationMapProps = {
  title: string
  tensor: Tensor
  /** Channels to draw, from top to bottom. */
  rows: number[]
  layer: number
  max: number
}

function ActivationMap({ title, tensor, rows, layer, max }: ActivationMapProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [hovered, setHovered] = useState<{ row: number; step: number } | null>(null)
  const { channels, length, values } = tensor
  const active = findActiveChannels(tensor).length
  const channel = hovered ? rows[hovered.row] : undefined

  useEffect(function drawActivations() {
    const context = canvas.current?.getContext('2d')
    if (!context) return
    context.clearRect(0, 0, length, rows.length)
    if (rows.length === 0) return
    const ink = getComputedStyle(context.canvas).getPropertyValue('--color-ink').trim()
    const [red, green, blue] = [1, 3, 5].map((at) => parseInt(ink.slice(at, at + 2), 16))
    const image = context.createImageData(length, rows.length)
    rows.forEach((item, row) => {
      for (let step = 0; step < length; step++) {
        const strength = Math.min(1, values[item * length + step] / max)
        image.data.set([red, green, blue, strength * 255], (row * length + step) * 4)
      }
    })
    context.putImageData(image, 0, 0)
  })

  return (
    <figure>
      <figcaption className="mb-1.5 flex flex-wrap justify-between gap-x-6 text-sm">
        <span>
          <span className="mr-3 font-semibold">{title}</span>
          <span className="figures">
            {rows.length} × {length}
          </span>
          {rows.length === channels &&
            `, ${active} ${active === 1 ? 'channel' : 'channels'} active`}
        </span>
        <span className="figures text-muted">
          {hovered && channel !== undefined
            ? `channel ${channel + 1}, step ${hovered.step + 1}: ${values[channel * length + hovered.step].toFixed(3)}`
            : `light 0, dark ${max.toFixed(3)}`}
        </span>
      </figcaption>
      <div className="border-y border-rule bg-sheet pr-3 pl-[60px]">
        <canvas
          ref={canvas}
          width={length}
          height={Math.max(1, rows.length)}
          role="img"
          aria-label={`${title}, ${rows.length} channels by ${length} steps, ${active} active`}
          className={`block touch-pan-y [image-rendering:pixelated] ${rows.length === channels ? HEIGHTS[layer] : 'h-16'}`}
          style={{ width: `${((length * 5 ** layer) / WINDOW) * 100}%` }}
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect()
            const at = (offset: number, size: number, count: number) =>
              Math.min(count - 1, Math.max(0, Math.floor((offset / size) * count)))
            setHovered({
              row: at(event.clientY - box.top, box.height, rows.length),
              step: at(event.clientX - box.left, box.width, length),
            })
          }}
          onPointerLeave={() => setHovered(null)}
        />
      </div>
    </figure>
  )
}

function findActiveChannels({ channels, length, values }: Tensor) {
  return Array.from({ length: channels }, (_, channel) => channel).filter((channel) =>
    values.subarray(channel * length, (channel + 1) * length).some((value) => value > 0),
  )
}
