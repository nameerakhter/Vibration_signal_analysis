import { CONDITIONS, type Condition } from '@/lib/bearing'

const SHAPES: Record<Condition, string> = {
  normal: 'M-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0Z',
  ball: 'M-4-4H4V4H-4Z',
  inner: 'M0-5.2 5 4H-5Z',
  outer: 'M0-5.6 5.6 0 0 5.6-5.6 0Z',
}

/** SVG path of a class. Each class has its own shape, so color is never the only cue. */
export function ClassShape({ condition }: { condition: Condition }) {
  return (
    <path
      d={SHAPES[condition]}
      fill={CONDITIONS[condition].color}
      stroke="var(--color-paper)"
      strokeWidth={0.75}
    />
  )
}

export function ClassName({ condition }: { condition: Condition }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg aria-hidden viewBox="-6 -6 12 12" className="size-3 shrink-0">
        <ClassShape condition={condition} />
      </svg>
      {CONDITIONS[condition].label}
    </span>
  )
}
