import { createFileRoute, useRouter } from '@tanstack/react-router'

import Apparatus from './-components/study/apparatus'
import Colophon from './-components/study/colophon'
import Limits from './-components/study/limits'
import Method from './-components/study/method'
import Results from './-components/study/results'
import { loadStudyData } from './-components/study/study-data'
import TitleBlock from './-components/study/title-block'
import WhyBearings from './-components/study/why-bearings'

export const Route = createFileRoute('/')({
  loader: loadStudyData,
  component: Page,
  errorComponent: LoadFailed,
})

function Page() {
  const data = Route.useLoaderData()
  return (
    <>
      <Apparatus data={data}>
        <TitleBlock />
      </Apparatus>
      <div className="mx-auto max-w-[88rem] space-y-24 px-4 pt-24 pb-24 sm:px-8 lg:space-y-36 lg:pt-32">
        <WhyBearings data={data} />
        <Method recording={data.outer} />
        <Results />
        <Limits />
        <Colophon />
      </div>
    </>
  )
}

function LoadFailed() {
  const router = useRouter()
  return (
    <div className="mx-auto max-w-[88rem] px-4 py-10 sm:px-8">
      <div className="max-w-3xl">
        <TitleBlock />
      </div>
      <p role="alert" className="mt-16 border-t border-rule pt-4">
        The list of recordings did not load, so the figures cannot be drawn.{' '}
        <button
          type="button"
          className="underline underline-offset-4"
          onClick={() => void router.invalidate()}
        >
          Load it again
        </button>
      </p>
    </div>
  )
}
