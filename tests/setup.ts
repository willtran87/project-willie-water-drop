import '@testing-library/jest-dom'

// jsdom can't draw, and logs an error whenever a component asks for a canvas
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => null
}
