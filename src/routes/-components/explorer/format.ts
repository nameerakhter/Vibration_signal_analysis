export function significant(value: number, digits = 4) {
  if (value === 0) return '0'
  const size = Math.abs(value)
  if (size < 1e-4 || size >= 1e7) return value.toExponential(digits - 1)
  return value.toPrecision(digits)
}
