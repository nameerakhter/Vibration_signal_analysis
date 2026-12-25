import { analyze, type AnalysisRequest } from './analyze'

self.onmessage = ({ data }: MessageEvent<{ id: number; request: AnalysisRequest }>) => {
  self.postMessage({ id: data.id, analysis: analyze(data.request) })
}
