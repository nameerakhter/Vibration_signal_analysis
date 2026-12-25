import { Link } from '@tanstack/react-router'

import { PAPER } from '@/lib/paper'

import CitationBlock from './citation-block'
import Section from './section'

const LINK = 'underline underline-offset-4 hover:text-trace'

function Colophon() {
  return (
    <Section
      id="continue"
      title="Look at the data and the model yourself"
      intro={
        <ul className="space-y-4">
          <li>
            <Link to="/explorer" className={`inline-block py-1 font-wide text-xl ${LINK}`}>
              Signal explorer
            </Link>
            <p>All 16 recordings: four conditions at four motor loads.</p>
          </li>
          <li>
            <Link to="/model" className={`inline-block py-1 font-wide text-xl ${LINK}`}>
              Model
            </Link>
            <p>The 2026 re-run of the pipeline, running in your browser.</p>
          </li>
        </ul>
      }
    >
      <div className="mt-20 grid gap-x-10 gap-y-14 border-t border-rule pt-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h3 className="text-xl">Authors</h3>
          <ul className="mt-4 space-y-3">
            {PAPER.authors.map((author) => (
              <li key={author.name}>
                {author.name}
                <span className="block text-sm text-muted">{author.affiliation}</span>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-[52ch] text-sm text-muted">
            Muhammad Nameer Akhtar worked on this study as a research intern at IIT Roorkee in 2024
            and built this software.
          </p>
        </div>
        <div className="min-w-0 lg:col-span-7">
          <CitationBlock />
          <h3 className="mt-12 text-xl">Data</h3>
          <p className="mt-3 max-w-[68ch]">
            The recordings and the bearing dimensions come from the{' '}
            <a className={LINK} href="https://engineering.case.edu/bearingdatacenter">
              Case Western Reserve University Bearing Data Center
            </a>
            . This site uses up to the first 120,000 drive-end samples of each file, at 12 kHz. CWRU
            recorded the normal files at 48 kHz, so they are resampled.
          </p>
        </div>
      </div>
    </Section>
  )
}

export default Colophon
