import { drawSheet } from './sheet'
import { arrangeBy } from './sprites'

export interface DrawRequest {
  name: string
  density: number
  arrangement: number
}

const thread = self as unknown as {
  onmessage: (event: MessageEvent<DrawRequest>) => void
  postMessage(message: unknown, transfer: Transferable[]): void
}

thread.onmessage = ({ data: { name, density, arrangement } }) => {
  arrangeBy(arrangement)
  const sheet = drawSheet(name, density)
  thread.postMessage(sheet, [sheet.pixels.buffer as ArrayBuffer])
}
