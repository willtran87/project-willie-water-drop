import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { startAudio } from './audio/music'
import App from './App'

startAudio()

const RETRIED = 'willie-water-drop-retried'

/** Whether the page has just been fetched again. */
function hasRetried() {
  try {
    const isRecent = Date.now() - Number(sessionStorage.getItem(RETRIED)) < 60_000
    sessionStorage.setItem(RETRIED, String(Date.now()))
    return isRecent
  } catch {
    return performance.getEntriesByType('navigation').some(entry => (entry as PerformanceNavigationTiming).type === 'reload')
  }
}

// A page left open while a new version came out asks for files that are gone, so fetch the new page. Only once, in case that isn't it.
window.addEventListener('vite:preloadError', () => {
  if (!hasRetried()) window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
