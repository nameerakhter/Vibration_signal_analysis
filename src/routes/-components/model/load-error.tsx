import { useRouter } from '@tanstack/react-router'

type LoadErrorProps = { title: string; error: unknown }

function LoadError({ title, error }: LoadErrorProps) {
  const router = useRouter()
  return (
    <div role="alert">
      <p>
        {title} {error instanceof Error && error.message}
      </p>
      <button
        type="button"
        className="mt-4 min-h-11 border border-ink px-4 hover:bg-ink hover:text-paper"
        onClick={() => void router.invalidate()}
      >
        Try again
      </button>
    </div>
  )
}

export default LoadError
