import { useState } from 'react'

type DropZoneProps = React.PropsWithChildren<{ onFile: (file: File) => void }>

export function DropZone({ onFile, children }: DropZoneProps) {
  const [isOver, setIsOver] = useState(false)
  const hasFiles = (event: React.DragEvent) => event.dataTransfer.types.includes('Files')
  return (
    <div
      onDragEnter={(event) => hasFiles(event) && setIsOver(true)}
      onDragOver={(event) => hasFiles(event) && event.preventDefault()}
      onDragLeave={(event) => {
        const next = event.relatedTarget
        if (!(next instanceof Node && event.currentTarget.contains(next))) setIsOver(false)
      }}
      onDrop={(event) => {
        if (!hasFiles(event)) return
        event.preventDefault()
        setIsOver(false)
        const file = event.dataTransfer.files[0]
        if (file) onFile(file)
      }}
    >
      {children}
      {isOver && (
        <div className="pointer-events-none fixed inset-3 z-50 grid place-items-center border-2 border-dashed border-ink bg-paper/90">
          <p className="font-wide text-2xl font-semibold">Drop the .mat or .csv file to open it</p>
        </div>
      )}
    </div>
  )
}
