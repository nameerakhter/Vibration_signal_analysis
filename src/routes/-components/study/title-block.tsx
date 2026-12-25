import { Link } from '@tanstack/react-router'

import { PAPER } from '@/lib/paper'

function TitleBlock() {
  return (
    <>
      <h1 className="font-wide text-[clamp(1.9rem,3.15vw,3.1rem)]">{PAPER.title}</h1>
      <p className="mt-6 max-w-[34ch] leading-snug">
        {PAPER.authors.map((author) => author.name).join(', ')}
      </p>
      <p className="mt-3 max-w-[44ch] text-sm text-muted">
        IEEE IATMSI 2025, {PAPER.place}, {PAPER.dates}
      </p>
      <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <a
          href={PAPER.url}
          className="bg-ink px-4 py-2 text-paper transition-colors hover:bg-trace"
        >
          Read the paper
        </a>
        <Link to="/explorer" className="underline underline-offset-4 hover:text-trace">
          Open the signal explorer
        </Link>
        <Link to="/model" className="underline underline-offset-4 hover:text-trace">
          Run the model
        </Link>
      </p>
    </>
  )
}

export default TitleBlock
