type MatrixTableProps = {
  caption: string
  rowTitle: string
  columnTitle: string
  labels: string[]
  values: number[][]
  format: (value: number, row: number, column: number) => React.ReactNode
  /** Background tint of a cell, 0 to 1. */
  tint: (value: number, row: number, column: number) => number
}

function MatrixTable(props: MatrixTableProps) {
  const { caption, rowTitle, columnTitle, labels, values, format, tint } = props
  return (
    <table className="w-full table-fixed text-center text-sm">
      <caption className="mb-2 text-left font-semibold">{caption}</caption>
      <thead>
        <tr className="border-t border-ink text-muted">
          <td />
          <th colSpan={labels.length} className="pt-2 font-normal">
            {columnTitle}
          </th>
        </tr>
        <tr>
          <th className="py-2 text-left font-normal text-muted">{rowTitle}</th>
          {labels.map((label) => (
            <th key={label} scope="col" className="py-2 font-semibold">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="figures">
        {values.map((row, i) => (
          <tr key={labels[i]}>
            <th scope="row" className="py-2 text-left font-sans font-semibold">
              {labels[i]}
            </th>
            {row.map((value, j) => (
              <td
                key={labels[j]}
                className="border-2 border-paper py-2"
                style={{
                  background: `color-mix(in srgb, var(--color-normal) ${tint(value, i, j) * 40}%, var(--color-sheet))`,
                }}
              >
                {format(value, i, j)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default MatrixTable
