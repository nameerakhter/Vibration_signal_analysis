import type { Spectrum } from '@/lib/dsp/spectrum'

import { significant } from './format'
import { markersFor, peakAtMarker, TOLERANCE } from './markers'
import type { Result } from './result'
import type { Search } from './search'

type MarkerTableProps = { result: Result; spectrum: Spectrum; search: Search; showTag: boolean }

export function MarkerTable({ result, spectrum, search, showTag }: MarkerTableProps) {
  const markers = markersFor(result.source.rpm, search)
  if (markers.length === 0) return null
  return (
    <table className="w-full self-start text-left text-sm">
      <caption className="pb-2 text-left">
        <span className="font-wide font-semibold">
          {showTag && `${result.tag}  `}Largest line near each marker
        </span>
        <span className="block text-xs text-muted">
          Within ±{TOLERANCE * 100} % of the calculated frequency, or one line if that is wider. One
          line can be near two markers.
        </span>
      </caption>
      <thead className="border-y border-ink text-xs text-muted">
        <tr>
          <th className="py-1.5 font-normal">Marker</th>
          <th className="py-1.5 text-right font-normal">Calculated, Hz</th>
          <th className="py-1.5 text-right font-normal">Found, Hz</th>
          <th className="py-1.5 text-right font-normal">Amplitude, {result.plotUnit}</th>
        </tr>
      </thead>
      <tbody>
        {markers.map((marker) => {
          const peak = peakAtMarker(spectrum, marker.x)
          return (
            <tr key={marker.label} className="border-b border-grid">
              <th className="py-1 font-normal" scope="row">
                {marker.label}
              </th>
              <td className="figures text-right">{marker.x.toFixed(2)}</td>
              <td className="figures text-right">{peak?.frequency.toFixed(2) ?? 'none'}</td>
              <td className="figures text-right">{peak ? significant(peak.amplitude) : 'none'}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
