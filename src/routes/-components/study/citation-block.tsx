import { useState } from 'react'

import { PAPER } from '@/lib/paper'

const BIBTEX = `@inproceedings{kumar2025bearing,
  title     = {${PAPER.title}},
  author    = {Kumar, Rajeev and Anand, R. S. and Akhtar, Muhammad Nameer and Khanna, Rintu},
  booktitle = {${PAPER.venue}},
  address   = {${PAPER.place}},
  year      = {2025},
  month     = mar,
  pages     = {1--5},
  doi       = {${PAPER.doi}}
}`

const MESSAGES = {
  idle: 'Copy BibTeX',
  copied: 'Copied',
  failed: 'Copy failed, select the text',
}

function CitationBlock() {
  const [status, setStatus] = useState<keyof typeof MESSAGES>('idle')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(BIBTEX)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h3 className="text-xl">Cite the paper</h3>
        <button
          type="button"
          onClick={() => void copy()}
          className="min-h-10 text-sm underline underline-offset-4 hover:text-trace"
        >
          <span aria-live="polite">{MESSAGES[status]}</span>
        </button>
      </div>
      <pre
        tabIndex={0}
        aria-label="BibTeX entry"
        className="mt-3 border-y border-rule bg-sheet px-4 py-4 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap"
      >
        {BIBTEX}
      </pre>
    </div>
  )
}

export default CitationBlock
