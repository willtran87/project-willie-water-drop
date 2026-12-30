import { Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router'
import { Film } from './components/ui/Film'
import { Water, WaterTransitions } from './components/ui/Water'
import { useEveryThumb } from './hooks/useEveryThumb'
import { useMenuKeys } from './hooks/useMenuKeys'
import { useMenuSounds } from './hooks/useMenuSounds'
import { Guard } from './pages/Guard'
import { TitlePage } from './pages/TitlePage'
import { CastPage } from './pages/CastPage'
import { OpeningPage } from './pages/OpeningPage'
import { LevelSelectPage } from './pages/LevelSelectPage'
import { fetchGameSoon, GamePage } from './pages/lazyGame'
import { EndingPage } from './pages/EndingPage'
import { FinalePage } from './pages/FinalePage'
import { FactsPage } from './pages/FactsPage'
import { NotFoundPage } from './pages/NotFoundPage'

function App() {
  useEveryThumb()
  useMenuKeys()
  useMenuSounds()
  useEffect(fetchGameSoon, [])
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Film />
      <WaterTransitions>
        <Guard>
          <Routes>
            <Route path="/" element={<TitlePage />} />
            <Route path="/opening" element={<OpeningPage />} />
            <Route path="/levels" element={<LevelSelectPage />} />
            <Route
              path="/game/:levelId"
              element={<Suspense fallback={<div className="screen"><Water state="full" /></div>}><GamePage /></Suspense>}
            />
            <Route path="/facts" element={<FactsPage />} />
            <Route path="/cast" element={<CastPage />} />
            <Route path="/finale" element={<FinalePage />} />
            <Route path="/ending" element={<EndingPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Guard>
      </WaterTransitions>
    </BrowserRouter>
  )
}

export default App
