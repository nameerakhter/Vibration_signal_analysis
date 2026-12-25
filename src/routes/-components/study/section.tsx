type SectionProps = React.PropsWithChildren<{
  id: string
  title: string
  /** Running text beside the title. Figures go in the children, at full width. */
  intro: React.ReactNode
}>

function Section({ id, title, intro, children }: SectionProps) {
  return (
    <section aria-labelledby={id} className="scroll-mt-20">
      <div className="grid gap-x-10 gap-y-6 border-t border-ink pt-5 lg:grid-cols-12">
        <h2 id={id} className="font-wide text-3xl lg:col-span-5 lg:text-4xl">
          {title}
        </h2>
        <div className="max-w-[68ch] space-y-4 lg:col-span-7">{intro}</div>
      </div>
      {children}
    </section>
  )
}

export default Section
