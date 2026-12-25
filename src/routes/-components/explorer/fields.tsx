import { useId, useState } from 'react'

import { cn } from '@/lib/utils'

const CONTROL =
  'h-9 w-full min-w-0 border border-rule bg-sheet px-2 text-sm hover:border-muted disabled:text-muted'

type GroupProps = React.PropsWithChildren<{ title: string }>

export function Group({ title, children }: GroupProps) {
  return (
    <fieldset className="border-t border-ink pt-3 pb-6">
      <legend className="sr-only">{title}</legend>
      <h2 aria-hidden="true" className="mb-2 font-wide text-sm">
        {title}
      </h2>
      <div className="grid gap-2">{children}</div>
    </fieldset>
  )
}

type RowProps = React.PropsWithChildren<{ label: string; htmlFor?: string }>

export function Row({ label, htmlFor, children }: RowProps) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3 text-sm">
      {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span aria-hidden="true">{label}</span>}
      {children}
    </div>
  )
}

export function Hint({ children }: React.PropsWithChildren) {
  return <p className="text-xs leading-snug text-muted">{children}</p>
}

type NumberFieldProps = {
  label: string
  unit?: string
  value: number | undefined
  min: number
  max: number
  step: number
  integer?: boolean
  onCommit: (value: number) => void
}

/** Commits on Enter, on blur and with the arrow keys. A value outside the limits moves to the limit. */
export function NumberField({
  label,
  unit,
  value,
  min,
  max,
  step,
  integer,
  onCommit,
}: NumberFieldProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const shown = value === undefined ? '' : String(Number(value.toPrecision(7)))

  const commit = (next: number) => {
    setDraft(null)
    if (!Number.isFinite(next)) return
    const limited = Math.min(max, Math.max(min, integer ? Math.round(next) : next))
    if (limited !== value) onCommit(limited)
  }
  const commitDraft = () => {
    if (draft === null) return
    commit(draft.trim() === '' ? NaN : Number(draft.replaceAll(',', '')))
  }

  return (
    <Row label={label} htmlFor={id}>
      <span className="flex items-center gap-2">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={cn(CONTROL, 'figures text-right')}
          value={draft ?? shown}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitDraft}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commitDraft()
            if (event.key === 'Escape') setDraft(null)
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
            event.preventDefault()
            commit(Number(draft ?? value ?? min) + (event.key === 'ArrowUp' ? step : -step))
          }}
        />
        {unit && <span className="w-7 shrink-0 text-xs text-muted">{unit}</span>}
      </span>
    </Row>
  )
}

type SelectFieldProps = React.PropsWithChildren<{
  label: string
  value: string
  onChange: (value: string) => void
}>

export function SelectField({ label, value, onChange, children }: SelectFieldProps) {
  const id = useId()
  return (
    <Row label={label} htmlFor={id}>
      <select
        id={id}
        className={CONTROL}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {children}
      </select>
    </Row>
  )
}

type ChoiceFieldProps<T extends string> = {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

export function ChoiceField<T extends string>({
  label,
  value,
  options,
  onChange,
}: ChoiceFieldProps<T>) {
  const name = useId()
  return (
    <Row label={label}>
      <div role="radiogroup" aria-label={label} className="flex border border-rule bg-sheet">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex h-[2.125rem] flex-1 cursor-pointer items-center justify-center px-2 text-center text-sm hover:bg-grid has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-trace"
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </Row>
  )
}

type ActionButtonProps = React.ComponentProps<'button'>

export function ActionButton({ className, ...props }: ActionButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        'h-9 border border-ink px-3 text-sm whitespace-nowrap hover:bg-ink hover:text-paper disabled:border-rule disabled:text-muted disabled:hover:bg-transparent',
        className,
      )}
      {...props}
    />
  )
}
