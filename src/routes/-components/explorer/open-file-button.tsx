import { useRef } from 'react'

import { ActionButton } from './fields'

type OpenFileButtonProps = { reading: boolean; onFile: (file: File) => void; className?: string }

export function OpenFileButton({ reading, onFile, className }: OpenFileButtonProps) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <ActionButton className={className} disabled={reading} onClick={() => input.current?.click()}>
        {reading ? 'Reading the file' : 'Open a .mat or .csv file'}
      </ActionButton>
      <input
        ref={input}
        type="file"
        accept=".mat,.csv,.txt"
        aria-label="Signal file"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onFile(file)
          event.target.value = ''
        }}
      />
    </>
  )
}
