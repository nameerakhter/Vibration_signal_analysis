import type { Condition } from '@/lib/bearing'

import type { Model } from './data'

export const WINDOW = 1024
const POOL = 5

/** Values are channel-major: values[channel * length + step]. */
export type Tensor = { channels: number; length: number; values: Float32Array }
export type Vote = { a: Condition; b: Condition; decision: number; winner: Condition }
export type Inference = {
  /** Output of each conv layer after ReLU, before pooling. */
  activations: Tensor[]
  pca: Float32Array
  votes: Vote[]
  predicted: Condition
}

/** Runs the full classifier on one raw window of 1024 samples, in g. */
export function runModel(model: Model, window: Float32Array): Inference {
  if (window.length !== WINDOW) throw new Error(`Expected ${WINDOW} samples, got ${window.length}`)
  const { weights } = model
  const input = { channels: 1, length: WINDOW, values: scale(window, model) }
  const first = conv1d(input, weights.conv1Weight, weights.conv1Bias)
  const second = conv1d(maxPool(first), weights.conv2Weight, weights.conv2Bias)
  const third = conv1d(maxPool(second), weights.conv3Weight, weights.conv3Bias)
  const pca = project(maxPool(third).values, model)
  const votes = vote(pca, model)
  return { activations: [first, second, third], pca, votes, predicted: elect(votes, model.classes) }
}

/** MinMax scaling per window position, with the range of the training windows. */
function scale(window: Float32Array, { weights: { scalerMin, scalerMax } }: Model) {
  return window.map((value, i) => (value - scalerMin[i]) / (scalerMax[i] - scalerMin[i]))
}

/** Kernel 3, zero padding 1, then ReLU. Weights are [output][input][kernel]. */
function conv1d(input: Tensor, weights: Float32Array, bias: Float32Array): Tensor {
  const { length } = input
  const channels = bias.length
  const values = new Float32Array(channels * length)
  const padded = new Float32Array(length + 2)
  for (let o = 0; o < channels; o++) values.fill(bias[o], o * length, (o + 1) * length)
  for (let i = 0; i < input.channels; i++) {
    padded.set(input.values.subarray(i * length, (i + 1) * length), 1)
    for (let o = 0; o < channels; o++) {
      const w = (o * input.channels + i) * 3
      const [before, center, after] = weights.subarray(w, w + 3)
      const row = o * length
      for (let t = 0; t < length; t++) {
        values[row + t] += before * padded[t] + center * padded[t + 1] + after * padded[t + 2]
      }
    }
  }
  for (let k = 0; k < values.length; k++) if (values[k] < 0) values[k] = 0
  return { channels, length, values }
}

/** Width 5, stride 5, for inputs after ReLU. An incomplete last group is dropped. */
function maxPool({ channels, length, values }: Tensor): Tensor {
  const pooled = Math.floor(length / POOL)
  const output = new Float32Array(channels * pooled)
  for (let c = 0; c < channels; c++) {
    for (let t = 0; t < pooled * POOL; t++) {
      const target = c * pooled + Math.floor(t / POOL)
      output[target] = Math.max(output[target], values[c * length + t])
    }
  }
  return { channels, length: pooled, values: output }
}

function project(features: Float32Array, { weights: { pcaMean, pcaComponents } }: Model) {
  const size = pcaMean.length
  return Float32Array.from({ length: pcaComponents.length / size }, (_, component) => {
    let sum = 0
    for (let i = 0; i < size; i++) {
      sum += (features[i] - pcaMean[i]) * pcaComponents[component * size + i]
    }
    return sum
  })
}

/**
 * One RBF SVM per class pair, in scikit-learn's layout: support vectors are grouped by class,
 * and row j - 1 of dualCoef holds the coefficients of class i against class j when j > i.
 */
function vote(pca: Float32Array, { classes, gamma, supportCounts, weights }: Model): Vote[] {
  const { supportVectors, dualCoef, intercept } = weights
  const total = supportVectors.length / pca.length
  const kernel = Float64Array.from({ length: total }, (_, sv) => {
    let distance = 0
    for (let i = 0; i < pca.length; i++) {
      distance += (pca[i] - supportVectors[sv * pca.length + i]) ** 2
    }
    return Math.exp(-gamma * distance)
  })
  const groupStart = supportCounts.map((_, i) =>
    supportCounts.slice(0, i).reduce((sum, count) => sum + count, 0),
  )
  const weigh = (group: number, row: number) => {
    let sum = 0
    for (let sv = groupStart[group]; sv < groupStart[group] + supportCounts[group]; sv++) {
      sum += dualCoef[row * total + sv] * kernel[sv]
    }
    return sum
  }
  const pairs = classes.flatMap((_, i) => classes.slice(i + 1).map((_, k) => [i, i + 1 + k]))
  return pairs.map(([i, j], pair) => {
    const decision = weigh(i, j - 1) + weigh(j, i) + intercept[pair]
    return {
      a: classes[i],
      b: classes[j],
      decision,
      winner: decision > 0 ? classes[i] : classes[j],
    }
  })
}

export function countVotes(votes: Vote[], condition: Condition) {
  return votes.filter((item) => item.winner === condition).length
}

/** A tie goes to the class that comes first, as in scikit-learn. */
function elect(votes: Vote[], classes: Condition[]) {
  return classes.reduce((best, item) =>
    countVotes(votes, item) > countVotes(votes, best) ? item : best,
  )
}
