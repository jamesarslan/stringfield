import type { Project } from './model.ts'
import { wav } from './sound.ts'

self.onmessage = ({ data }: MessageEvent<Project>) => {
  const bytes = wav(data)
  self.postMessage(bytes, { transfer: [bytes] })
}
