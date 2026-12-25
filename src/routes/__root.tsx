import { createRootRoute, Link, Outlet } from '@tanstack/react-router'

import { PAPER } from '@/lib/paper'

export const Route = createRootRoute({ component: RootLayout, notFoundComponent: NotFound })

const NAV = [
  { to: '/', label: 'Study' },
  { to: '/explorer', label: 'Signal explorer' },
  { to: '/model', label: 'Model' },
] as const

function RootLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-rule bg-paper">
        <div className="mx-auto flex h-14 max-w-[88rem] items-center justify-between gap-6 px-4 sm:px-8">
          <Link to="/" className="hidden font-wide text-sm font-semibold sm:block">
            Bearing Fault Investigation
          </Link>
          <nav aria-label="Main" className="flex h-full gap-5 text-sm sm:gap-7">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex h-full items-center border-b-2 border-transparent text-muted transition-colors hover:text-ink aria-[current=page]:border-trace aria-[current=page]:text-ink"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-rule">
        <div className="mx-auto flex max-w-[88rem] flex-wrap justify-between gap-x-10 gap-y-3 px-4 py-8 text-sm text-muted sm:px-8">
          <p>Recordings: Case Western Reserve University Bearing Data Center.</p>
          <p className="flex gap-6">
            <a className="underline underline-offset-4 hover:text-ink" href={PAPER.url}>
              Paper
            </a>
            <a className="underline underline-offset-4 hover:text-ink" href={PAPER.repository}>
              Source code
            </a>
          </p>
        </div>
      </footer>
    </div>
  )
}

function NotFound() {
  return (
    <div className="mx-auto max-w-[88rem] px-4 py-24 sm:px-8">
      <h1 className="font-wide text-4xl">This page does not exist</h1>
      <Link to="/" className="mt-6 inline-block underline underline-offset-4">
        Go to the study
      </Link>
    </div>
  )
}
