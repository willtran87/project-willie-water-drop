import '@testing-library/jest-dom'
import { vi } from 'vitest'
import { configure } from '@testing-library/react'

// Signs take their time to appear, and a busy computer can add to that
configure({ asyncUtilTimeout: 4000 })

// jsdom can't draw, and logs an error whenever a component asks for a canvas
if (typeof HTMLCanvasElement !== 'undefined') {
  vi.stubGlobal('ImageData', class {})
  HTMLCanvasElement.prototype.getContext = () => null
}
