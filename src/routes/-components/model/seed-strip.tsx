type SeedStripProps = { values: number[]; mean: number; range: [number, number] }

/** One dot per seed, and a line at the mean. */
function SeedStrip({ values, mean, range: [min, max] }: SeedStripProps) {
  const x = (value: number) => `${((value - min) / (max - min)) * 100}%`
  return (
    <svg
      role="img"
      aria-label={`Accuracy per seed: ${values.map((value) => value.toFixed(1)).join(', ')}`}
      className="block h-8 w-full overflow-visible"
    >
      <line x2="100%" y1="50%" y2="50%" stroke="var(--color-rule)" />
      <line x1={x(mean)} x2={x(mean)} y2="100%" stroke="var(--color-ink)" strokeWidth={2} />
      {values.map((value, seed) => (
        <circle
          key={seed}
          cx={x(value)}
          cy="50%"
          r={4.5}
          fill="var(--color-normal)"
          fillOpacity={0.55}
          stroke="var(--color-paper)"
        />
      ))}
    </svg>
  )
}

export default SeedStrip
