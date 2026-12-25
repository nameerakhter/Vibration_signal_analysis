import { CONDITIONS, type Condition } from '@/lib/bearing'
import type { SignalFile } from '@/lib/mat/signal-file'
import type { Recording } from '@/lib/recordings'

import { Group, Hint, NumberField, SelectField } from './fields'
import { OpenFileButton } from './open-file-button'
import { FILE_SAMPLING_RATES, LOCAL_FILE } from './search'
import { fileChannel, isNormalFile, recordingTitle, type Source } from './source'
import { useExplorerSearch } from './use-explorer-search'

type SourceControlsProps = {
  recordings: Recording[]
  file: SignalFile | null
  source: Source | undefined
  comparison: Source | undefined
  reading: boolean
  fileError: string | null
  onFile: (file: File) => void
}

export function SourceControls({
  recordings,
  file,
  source,
  comparison,
  reading,
  fileError,
  onFile,
}: SourceControlsProps) {
  const [search, update] = useExplorerSearch()
  const resampled = [source, comparison].find((item) => item?.resampledFrom)
  return (
    <Group title="Source">
      <SelectField
        label="Recording"
        value={search.rec}
        onChange={(rec) => update({ rec, rpm: undefined, from: undefined, to: undefined })}
      >
        {(file || search.rec === LOCAL_FILE) && (
          <option value={LOCAL_FILE}>{file?.name ?? 'Local file, not open'}</option>
        )}
        <RecordingOptions recordings={recordings} />
      </SelectField>
      <OpenFileButton reading={reading} onFile={onFile} />
      {fileError && (
        <p role="alert" className="border border-trace p-2 text-sm leading-snug">
          {fileError}
        </p>
      )}
      <Hint>Or drop a file anywhere on this page. The file stays on your computer.</Hint>
      {file && search.rec === LOCAL_FILE && <FileControls file={file} />}
      {source && (
        <>
          <NumberField
            label="Shaft speed"
            unit="rpm"
            value={source.rpm}
            min={1}
            max={100_000}
            step={1}
            onCommit={(rpm) => update({ rpm })}
          />
          <Hint>{source.rpmNote}</Hint>
        </>
      )}
      <SelectField
        label="Compare with"
        value={search.vs ?? ''}
        onChange={(vs) => update({ vs: vs || undefined })}
      >
        <option value="">Nothing</option>
        <RecordingOptions recordings={recordings} />
      </SelectField>
      {resampled?.resampledFrom && (
        <Hint>
          The normal recordings come from {resampled.resampledFrom / 1000} kHz files. They are
          resampled to {resampled.fs / 1000} kHz here, to match the fault recordings.
        </Hint>
      )}
    </Group>
  )
}

function FileControls({ file }: { file: SignalFile }) {
  const [search, update] = useExplorerSearch()
  const selected = fileChannel(file, search)
  return (
    <>
      <table className="my-1 w-full text-left text-xs">
        <caption className="sr-only">Signals in {file.name}</caption>
        <thead className="text-muted">
          <tr className="border-b border-rule">
            <th className="py-1 font-normal">Signal</th>
            <th className="py-1 font-normal">Position</th>
            <th className="py-1 text-right font-normal">Shape</th>
          </tr>
        </thead>
        <tbody>
          {file.channels.map((channel) => (
            <tr key={channel.name} className="border-b border-grid">
              <td>
                <label className="figures flex min-h-8 cursor-pointer items-center gap-2 break-all">
                  <input
                    type="radio"
                    name="channel"
                    className="accent-ink"
                    checked={channel === selected}
                    onChange={() =>
                      update({
                        channel: channel.name,
                        rpm: undefined,
                        from: undefined,
                        to: undefined,
                      })
                    }
                  />
                  {channel.name}
                </label>
              </td>
              <td>{channel.position}</td>
              <td className="figures text-right">{channel.dimensions.join(' × ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <SelectField
        label="Sampling rate"
        value={String(search.fs)}
        onChange={(value) => {
          const fs = FILE_SAMPLING_RATES.find((rate) => String(rate) === value)
          if (fs) update({ fs, from: undefined, to: undefined })
        }}
      >
        {FILE_SAMPLING_RATES.map((rate) => (
          <option key={rate} value={rate}>
            {rate / 1000} kHz
          </option>
        ))}
      </SelectField>
      <Hint>
        {isNormalFile(file)
          ? 'CWRU does not state the rate of its normal files. Their mains and shaft lines fit 48 kHz.'
          : 'The file does not store its sampling rate. Check that this one is right.'}
      </Hint>
    </>
  )
}

const CONDITION_ORDER: Condition[] = ['normal', 'outer', 'inner', 'ball']

function RecordingOptions({ recordings }: { recordings: Recording[] }) {
  return CONDITION_ORDER.map((condition) => (
    <optgroup key={condition} label={CONDITIONS[condition].label}>
      {recordings
        .filter((recording) => recording.condition === condition)
        .map((recording) => (
          <option key={recording.id} value={recording.id}>
            {recordingTitle(recording)}
          </option>
        ))}
    </optgroup>
  ))
}
