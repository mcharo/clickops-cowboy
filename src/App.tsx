import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LevelSelect } from './pages/level-select/LevelSelect'
import { ConsoleLayout } from './pages/ConsoleLayout'
import './index.css'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LevelSelect />} />
        <Route path="/console" element={<ConsoleLayout />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
