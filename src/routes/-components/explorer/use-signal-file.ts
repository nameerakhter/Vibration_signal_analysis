import { useState } from 'react'

import { SignalFileError } from '@/lib/mat/read-mat'
import { readSignalFile, type SignalFile } from '@/lib/mat/signal-file'

import { LOCAL_FILE } from './search'
import { likelySamplingRate } from './source'
import { useExplorerSearch } from './use-explorer-search'

/** Opens a file in memory only. A failed file leaves the current signal in place. */
export function useSignalFile() {
  const [search, update] = useExplorerSearch()
  const [file, setFile] = useState<SignalFile | null>(null)
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const open = async (picked: File) => {
    setReading(true)
    setError(null)
    try {
      const next = await readSignalFile(picked)
      setFile(next)
      update({
        rec: LOCAL_FILE,
        fs: likelySamplingRate(next, search.fs),
        channel: undefined,
        rpm: undefined,
        start: 0,
        count: undefined,
        segment: undefined,
        from: undefined,
        to: undefined,
      })
    } catch (cause) {
      const problem =
        cause instanceof SignalFileError
          ? cause.message
          : 'The browser could not read it. Check that the file is complete, then open it again.'
      setError(`${picked.name}: ${problem}`)
    } finally {
      setReading(false)
    }
  }
  return { file, reading, error, open }
}
