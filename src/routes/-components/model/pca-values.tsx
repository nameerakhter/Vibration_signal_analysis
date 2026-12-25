import { useState } from 'react'

type PcaValuesProps = {
  values: Float32Array
  /** Flattened features, of 1024, that the network uses on the training windows. */
  activeFeatures: number
}

function PcaValues({ values, activeFeatures }: PcaValuesProps) {
  const [hovered, setHovered] = useState<number | null>(null)
  const max = Math.max(...values.map(Math.abs))
  return (
    <section className="min-w-0">
      <h2 className="font-wide text-2xl">50 principal components</h2>
      <p className="mt-2 max-w-prose text-muted">
        The last layer is pooled and flattened to 1024 features, then PCA reduces them to{' '}
        {values.length} values. In this model only {activeFeatures} of the 1024 features respond to
        any training window. Components after number {activeFeatures} are therefore zero, apart from
        rounding.
      </p>
      <p className="figures mt-5 flex justify-between text-xs text-muted">
        <span>±{max.toFixed(4)}</span>
        <span>
          {hovered === null
            ? 'value per component'
            : `PC${hovered + 1}: ${formatValue(values[hovered])}`}
        </span>
      </p>
      <svg
        role="img"
        aria-label={`Bar chart of ${values.length} principal component values`}
        viewBox={`0 0 ${values.length} 2`}
        preserveAspectRatio="none"
        className="mt-1 block h-56 w-full touch-pan-y border-y border-rule"
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          const index = Math.floor(((event.clientX - box.left) / box.width) * values.length)
          setHovered(Math.min(values.length - 1, Math.max(0, index)))
        }}
        onPointerLeave={() => setHovered(null)}
      >
        {hovered !== null && <rect x={hovered} width={1} height={2} fill="var(--color-grid)" />}
        {Array.from(values, (value, i) => (
          <rect
            key={i}
            x={i + 0.15}
            width={0.7}
            y={value > 0 ? 1 - value / max : 1}
            height={Math.abs(value) / max}
            fill="var(--color-ink)"
          />
        ))}
        <line
          x2={values.length}
          y1={1}
          y2={1}
          stroke="var(--color-muted)"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <p className="figures mt-1 flex justify-between text-xs text-muted">
        <span>PC1</span>
        <span>PC{values.length}</span>
      </p>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer py-3">All values</summary>
        <ol className="figures mt-2 grid grid-cols-2 gap-x-6 text-xs sm:grid-cols-3">
          {Array.from(values, (value, i) => (
            <li key={i} className="flex justify-between border-b border-grid py-1">
              <span className="text-muted">PC{i + 1}</span> {formatValue(value)}
            </li>
          ))}
        </ol>
      </details>
    </section>
  )
}

export default PcaValues

function formatValue(value: number) {
  return Math.abs(value) < 1e-7 ? '0' : value.toPrecision(3)
}
