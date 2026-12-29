import { BrowserRouter, Routes, Route } from 'react-router'
import { WaterTransitions } from './components/ui/Water'
import { useMenuKeys } from './hooks/useMenuKeys'
import { useMenuSounds } from './hooks/useMenuSounds'
import { TitlePage } from './pages/TitlePage'
import { LevelSelectPage } from './pages/LevelSelectPage'
import { GamePage } from './pages/GamePage'
import { EndingPage } from './pages/EndingPage'
import { NotFoundPage } from './pages/NotFoundPage'

function App() {
  useMenuKeys()
  useMenuSounds()
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <WaterTransitions>
        <Routes>
          <Route path="/" element={<TitlePage />} />
          <Route path="/levels" element={<LevelSelectPage />} />
          <Route path="/game/:levelId" element={<GamePage />} />
          <Route path="/ending" element={<EndingPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </WaterTransitions>
    </BrowserRouter>
  )
}

export default App
