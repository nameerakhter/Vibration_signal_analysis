import { Link, useRouter, type ErrorComponentProps } from '@tanstack/react-router'

import { OpenFileButton } from './open-file-button'

export function PlotSkeleton() {
  return (
    <div className="order-1" role="status">
      <p className="mb-2 h-6 text-sm text-muted">Calculating</p>
      <div className="h-64 border-b border-l border-ink lg:h-[max(20rem,calc(100dvh-22rem))]" />
    </div>
  )
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-[88rem] px-4 py-5 sm:px-8">
      <h1 className="mb-5 font-wide text-2xl">Signal explorer</h1>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <PlotSkeleton />
        <div className="hidden h-[70dvh] border-t border-ink lg:block" />
      </div>
    </div>
  )
}

type NoFileProps = { reading: boolean; onFile: (file: File) => void }

export function NoFile({ reading, onFile }: NoFileProps) {
  return (
    <div className="order-1 border-t border-ink pt-6">
      <h2 className="font-wide text-xl">No file is open</h2>
      <p className="mt-3 max-w-prose">
        This link was made for a file on a computer. Files are never uploaded, so a link cannot
        carry one. Open the file again to see the same view, or choose a recording in the source
        list.
      </p>
      <OpenFileButton className="mt-5" reading={reading} onFile={onFile} />
    </div>
  )
}

export function LoadError({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div className="mx-auto max-w-[88rem] px-4 py-16 sm:px-8">
      <h1 className="font-wide text-2xl">The signal did not load</h1>
      <p className="mt-3 max-w-prose">
        {error instanceof Error ? error.message : 'Unknown problem'}. Check the connection and try
        again, or start with the first recording.
      </p>
      <p className="mt-6 flex flex-wrap items-center gap-6">
        <button
          type="button"
          className="h-10 border border-ink px-4 hover:bg-ink hover:text-paper"
          onClick={() => {
            reset()
            void router.invalidate()
          }}
        >
          Try again
        </button>
        <Link to="/explorer" search={{}} className="underline underline-offset-4">
          Open the first recording
        </Link>
      </p>
    </div>
  )
}
