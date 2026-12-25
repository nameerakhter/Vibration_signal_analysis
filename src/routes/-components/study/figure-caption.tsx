import { cn } from '@/lib/utils'

type FigureCaptionProps = React.PropsWithChildren<{ label: string; className?: string }>

function FigureCaption({ label, className, children }: FigureCaptionProps) {
  return (
    <figcaption className={cn('max-w-[72ch] text-sm text-muted', className)}>
      <span className="font-semibold text-ink">{label}.</span> {children}
    </figcaption>
  )
}

export default FigureCaption
