import type { Results } from '@/lib/model/data'

const LIMITS = [
  {
    title: 'The same physical bearing is in training and test',
    text: 'The split is by time within each recording. At the same load, the model has already seen the first 70 % of the recording it is tested on. At a different load, it has already seen the same bearing. These scores do not show how it performs on another bearing.',
  },
  {
    title: 'One fault size',
    text: 'All faults are 0.007 inch in diameter. The outer race fault is at the 6 o’clock position only. Larger faults and other positions are not tested.',
  },
  {
    title: 'Laboratory data',
    text: 'The faults were machined into the bearings and the recordings come from one test rig. Field machines have other vibration sources, sensors and wear patterns.',
  },
]

type LimitsProps = { results: Results }

function Limits({ results }: LimitsProps) {
  const counts = results.loads.map((row) => sum(row.windows.test))
  const smallest = Math.min(...counts)
  const limits = [
    ...LIMITS,
    {
      title: 'A small test set',
      text: `Each load has ${smallest} to ${Math.max(...counts)} test windows, and neighboring windows share half of their samples. One window is worth up to ${(100 / smallest).toFixed(2)} percentage points.`,
    },
  ]
  return (
    <section className="grid gap-x-16 gap-y-8 lg:grid-cols-[2fr_3fr]">
      <h2 className="font-wide text-3xl sm:text-4xl">What these results do not show</h2>
      <dl>
        {limits.map(({ title, text }) => (
          <div key={title} className="border-b border-rule py-5 first:pt-0">
            <dt className="font-semibold">{title}</dt>
            <dd className="mt-1 max-w-prose text-muted">{text}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default Limits

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0)
}
