import type { Condition } from './bearing'

export const PAPER = {
  title: 'An Improved Bearing Fault Investigation Scheme Using 1D CNN with PCA and SVM',
  authors: [
    { name: 'Rajeev Kumar', affiliation: 'Punjab Engineering College, Chandigarh' },
    { name: 'R S Anand', affiliation: 'Indian Institute of Technology Roorkee' },
    {
      name: 'Muhammad Nameer Akhtar',
      affiliation: 'University of Petroleum and Energy Studies, Dehradun',
    },
    { name: 'Rintu Khanna', affiliation: 'Punjab Engineering College, Chandigarh' },
  ],
  venue:
    '2025 IEEE International Conference on Interdisciplinary Approaches in Technology and Management for Social Innovation (IATMSI)',
  place: 'Gwalior, India',
  dates: '6–8 March 2025',
  doi: '10.1109/iatmsi64286.2025.10985009',
  url: 'https://doi.org/10.1109/iatmsi64286.2025.10985009',
  repository: 'https://github.com/nameerakhter/Vibration_signal_analysis',
}

type Scores = { precision: number; recall: number; f1: number }
export type PublishedResult = {
  load: number
  accuracy: { cnn: number; cnnPca: number }
  classes: Record<Condition, { cnn: Scores; cnnPca: Scores }>
}

const s = (precision: number, recall: number, f1: number): Scores => ({ precision, recall, f1 })

/** The results table as printed in the paper, in percent. Do not edit or recompute. */
export const PUBLISHED_RESULTS: PublishedResult[] = [
  {
    load: 0,
    accuracy: { cnn: 96.71, cnnPca: 99.27 },
    classes: {
      ball: { cnnPca: s(100, 97, 99), cnn: s(100, 87, 93) },
      inner: { cnnPca: s(100, 100, 100), cnn: s(100, 100, 100) },
      normal: { cnnPca: s(97, 100, 99), cnn: s(88, 100, 94) },
      outer: { cnnPca: s(100, 100, 100), cnn: s(100, 100, 100) },
    },
  },
  {
    load: 1,
    accuracy: { cnn: 97.1, cnnPca: 98.55 },
    classes: {
      ball: { cnnPca: s(100, 94, 97), cnn: s(100, 88, 94) },
      inner: { cnnPca: s(100, 100, 100), cnn: s(100, 100, 100) },
      normal: { cnnPca: s(95, 100, 97), cnn: s(90, 100, 95) },
      outer: { cnnPca: s(100, 100, 100), cnn: s(100, 100, 100) },
    },
  },
  {
    load: 2,
    accuracy: { cnn: 94.56, cnnPca: 97.82 },
    classes: {
      ball: { cnnPca: s(98, 93, 96), cnn: s(100, 78, 88) },
      inner: { cnnPca: s(100, 99, 99), cnn: s(100, 96, 98) },
      normal: { cnnPca: s(93, 100, 97), cnn: s(82, 100, 90) },
      outer: { cnnPca: s(100, 100, 100), cnn: s(100, 100, 100) },
    },
  },
  {
    load: 3,
    accuracy: { cnn: 97.82, cnnPca: 99.27 },
    classes: {
      ball: { cnnPca: s(100, 100, 100), cnn: s(100, 91, 95) },
      inner: { cnnPca: s(97, 100, 99), cnn: s(100, 100, 100) },
      normal: { cnnPca: s(100, 100, 100), cnn: s(92, 100, 96) },
      outer: { cnnPca: s(100, 97, 99), cnn: s(100, 100, 100) },
    },
  },
]
