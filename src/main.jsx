import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ToursProvider } from './context/ToursContext.jsx'
import { HorariosProvider } from './context/HorariosContext.jsx'
import { DisponibilidadProvider } from './context/DisponibilidadContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToursProvider>
          <HorariosProvider>
            <DisponibilidadProvider>
              <App />
            </DisponibilidadProvider>
          </HorariosProvider>
        </ToursProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
