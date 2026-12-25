import { z } from 'zod'

const conditionSchema = z.enum(['normal', 'ball', 'inner', 'outer'])

const ARRAYS = [
  'scalerMin',
  'scalerMax',
  'conv1Weight',
  'conv1Bias',
  'conv2Weight',
  'conv2Bias',
  'conv3Weight',
  'conv3Bias',
  'pcaMean',
  'pcaComponents',
  'supportVectors',
  'dualCoef',
  'intercept',
] as const

const manifestSchema = z.object({
  label: z.string(),
  seed: z.number(),
  /** Motor load, in hp, of the training recordings. */
  load: z.number(),
  /** Class order of the SVM. */
  classes: z.array(conditionSchema),
  gamma: z.number(),
  /** Largest activation per conv layer over the training windows. */
  activationMax: z.array(z.number()),
  /** Share of the variance on PC1 and PC2. */
  explainedVariance: z.array(z.number()),
  /** Flattened features, of 1024, that are above zero for at least one training window. */
  activeFeatures: z.number(),
  supportCounts: z.array(z.number()),
  /** Number of float32 values in model.bin. */
  length: z.number(),
  arrays: z.record(z.enum(ARRAYS), z.object({ shape: z.array(z.number()), offset: z.number() })),
  /** Percent correct on the held-out windows of loads 0 to 3. */
  accuracy: z.array(z.number()),
})

const testWindowSchema = z.object({
  condition: conditionSchema,
  load: z.number(),
  /** Index of the first sample in the recording. */
  start: z.number(),
  pc1: z.number(),
  pc2: z.number(),
  predicted: conditionSchema,
})

const matrixSchema = z.array(z.array(z.number()))
/** Percent. std is the sample standard deviation over seeds. */
const summarySchema = z.object({ mean: z.number(), std: z.number(), seeds: z.array(z.number()) })

const resultsSchema = z.object({
  label: z.string(),
  seeds: z.array(z.number()),
  versions: z.record(z.string(), z.string()),
  classes: z.array(conditionSchema),
  loads: z.array(
    z.object({
      load: z.number(),
      /** Window count per class, in class order. */
      windows: z.object({ train: z.array(z.number()), test: z.array(z.number()) }),
      cnnPca: summarySchema,
      /** Balanced accuracy of cnnPca: the mean of the recall of each class. */
      balanced: summarySchema,
      untrainedCnn: summarySchema,
      /** Per seed, as in the manifest. */
      activeFeatures: z.array(z.number()),
      /** Mean window count per seed. Rows are the true class. */
      confusion: matrixSchema,
    }),
  ),
  /** Rows are the training load, columns the test load. */
  crossLoad: z.object({ mean: matrixSchema, std: matrixSchema }),
})

type Manifest = z.infer<typeof manifestSchema>
export type TestWindow = z.infer<typeof testWindowSchema>
export type Results = z.infer<typeof resultsSchema>
export type Model = Manifest & { weights: Record<(typeof ARRAYS)[number], Float32Array> }

type ModelData = { model: Model; testWindows: TestWindow[]; results: Results }
let modelData: Promise<ModelData> | undefined

/** Everything the /model page needs except the recordings. Loaded once per visit. */
export function fetchModelData(): Promise<ModelData> {
  modelData ??= loadModelData().catch((error: unknown) => {
    modelData = undefined
    throw error
  })
  return modelData
}

async function loadModelData() {
  const [model, testWindows, results] = await Promise.all([
    fetchModel(),
    fetchTestWindows(),
    fetchResults(),
  ])
  return { model, testWindows, results }
}

async function fetchModel(): Promise<Model> {
  const [manifest, weights] = await Promise.all([
    request('model.json').then((response) => response.json()),
    request('model.bin').then((response) => response.arrayBuffer()),
  ])
  return parseModel(manifest, weights)
}

async function fetchTestWindows(): Promise<TestWindow[]> {
  const response = await request('test-windows.json')
  return parseTestWindows(await response.json())
}

async function fetchResults(): Promise<Results> {
  const response = await request('results.json')
  return resultsSchema.parse(await response.json())
}

export function parseTestWindows(json: unknown): TestWindow[] {
  return z.array(testWindowSchema).parse(json)
}

export function parseModel(json: unknown, buffer: ArrayBuffer): Model {
  const manifest = manifestSchema.parse(json)
  const values = new Float32Array(buffer)
  if (values.length !== manifest.length) throw new Error('Model weights are incomplete')
  const read = (name: (typeof ARRAYS)[number]) => {
    const { shape, offset } = manifest.arrays[name]
    return values.subarray(offset, offset + shape.reduce((a, b) => a * b, 1))
  }
  return {
    ...manifest,
    weights: {
      scalerMin: read('scalerMin'),
      scalerMax: read('scalerMax'),
      conv1Weight: read('conv1Weight'),
      conv1Bias: read('conv1Bias'),
      conv2Weight: read('conv2Weight'),
      conv2Bias: read('conv2Bias'),
      conv3Weight: read('conv3Weight'),
      conv3Bias: read('conv3Bias'),
      pcaMean: read('pcaMean'),
      pcaComponents: read('pcaComponents'),
      supportVectors: read('supportVectors'),
      dualCoef: read('dualCoef'),
      intercept: read('intercept'),
    },
  }
}

async function request(file: string) {
  const response = await fetch(`/data/model/${file}`)
  if (!response.ok) throw new Error(`${file} failed to load (${response.status})`)
  return response
}
