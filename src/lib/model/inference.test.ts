import { readFileSync } from 'node:fs'

import { expect, test } from 'vite-plus/test'
import { z } from 'zod'

import { parseModel, parseTestWindows } from './data'
import { runModel, WINDOW } from './inference'

const model = parseModel(
  readJson('public/data/model/model.json'),
  readBytes('public/data/model/model.bin'),
)

const fixture = z
  .array(
    z.object({
      recording: z.string(),
      start: z.number(),
      pca: z.array(z.number()),
      label: z.string(),
    }),
  )
  .length(12)
  .parse(readJson('research/parity.fixture.json'))

test.each(fixture)('matches scikit-learn on $recording at sample $start', (expected) => {
  const { pca, predicted } = runModel(model, readWindow(expected.recording, expected.start))
  const largest = Math.max(...expected.pca.map(Math.abs))
  const errors = expected.pca.map((value, i) => Math.abs(pca[i] - value) / largest)

  expect(predicted).toBe(expected.label)
  expect(pca.length).toBe(expected.pca.length)
  expect(Math.max(...errors)).toBeLessThan(1e-3)
})

test('gives the exported label for every held-out window of the training load', () => {
  const windows = parseTestWindows(readJson('public/data/model/test-windows.json')).filter(
    (item) => item.load === model.load,
  )
  const labels = windows.map(
    (item) => runModel(model, readWindow(`${item.condition}-${item.load}`, item.start)).predicted,
  )

  expect(windows.length).toBe(276)
  expect(labels).toEqual(windows.map((item) => item.predicted))
})

function readWindow(recording: string, start: number) {
  const signal = new Float32Array(readBytes(`public/data/recordings/${recording}.f32`))
  return signal.subarray(start, start + WINDOW)
}

function readBytes(path: string) {
  return new Uint8Array(readFileSync(path)).buffer
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}
