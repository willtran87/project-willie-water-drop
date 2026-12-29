import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { startAudio } from './audio/music'
import App from './App'

startAudio()

// A page left open while a new version came out asks for files that are gone, so fetch the new page. Only once, in case that isn't it.
window.addEventListener('vite:preloadError', () => {
  if (performance.getEntriesByType('navigation').some(entry => (entry as PerformanceNavigationTiming).type === 'reload')) return
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
