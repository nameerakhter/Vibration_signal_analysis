import { CatchBoundary, useRouter } from '@tanstack/react-router'
import { Suspense } from 'react'

import { cn } from '@/lib/utils'

type SignalBoundaryProps = React.PropsWithChildren<{
  resetKey: string
  /** Sets the height that the loaded figure will have. */
  className: string
}>

function SignalBoundary({ resetKey, className, children }: SignalBoundaryProps) {
  return (
    <CatchBoundary getResetKey={() => resetKey} errorComponent={LoadError}>
      <Suspense fallback={<LoadingTrace className={className} />}>{children}</Suspense>
    </CatchBoundary>
  )
}

export default SignalBoundary

function LoadingTrace({ className }: { className: string }) {
  return (
    <div role="status" className={cn('relative flex items-center', className)}>
      <div className="h-px w-full bg-rule" />
      <span className="absolute bg-paper pr-3 text-sm text-muted">Loading the recording</span>
    </div>
  )
}

function LoadError() {
  const router = useRouter()
  return (
    <div
      role="alert"
      className="flex min-h-60 flex-col items-start justify-center gap-2 border-y border-rule"
    >
      <p>The recording did not load.</p>
      <button
        type="button"
        className="underline underline-offset-4"
        onClick={() => void router.invalidate()}
      >
        Load it again
      </button>
    </div>
  )
}
