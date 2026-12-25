import { useId } from 'react'

type SliderProps = {
  label: string
  min: number
  max: number
  step: number
  value: number
  valueText: string
  /** Values to mark under the track. */
  marks?: number[]
  onChange: (value: number) => void
}

const THUMB = 14
const RANGE = [
  'block h-11 w-full cursor-pointer appearance-none bg-transparent',
  '[&::-webkit-slider-runnable-track]:h-0.5 [&::-webkit-slider-runnable-track]:bg-ink',
  '[&::-moz-range-track]:h-0.5 [&::-moz-range-track]:bg-ink',
  '[&::-webkit-slider-thumb]:-mt-3 [&::-webkit-slider-thumb]:h-6.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:bg-ink',
  '[&::-moz-range-thumb]:h-6.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:rounded-none [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-ink',
].join(' ')

function Slider({ label, min, max, step, value, valueText, marks = [], onChange }: SliderProps) {
  const id = useId()
  return (
    <>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="range"
        className={RANGE}
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
      {marks.length > 0 && (
        <div aria-hidden className="relative -mt-2 mb-2 h-3" style={{ marginInline: THUMB / 2 }}>
          {marks.map((mark) => (
            <span
              key={mark}
              className="absolute top-0 h-3 w-0.5 -translate-x-1/2 bg-trace"
              style={{ left: `${((mark - min) / (max - min)) * 100}%` }}
            />
          ))}
        </div>
      )}
    </>
  )
}

export default Slider
