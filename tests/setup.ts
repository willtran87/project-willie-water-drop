import '@testing-library/jest-dom'
import { vi } from 'vitest'

// jsdom can't draw, and logs an error whenever a component asks for a canvas
if (typeof HTMLCanvasElement !== 'undefined') {
  vi.stubGlobal('ImageData', class {})
  HTMLCanvasElement.prototype.getContext = () => null
}
