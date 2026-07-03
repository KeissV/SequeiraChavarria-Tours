import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ToursProvider } from './context/ToursContext.jsx'
import { HorariosProvider } from './context/HorariosContext.jsx'
import { DisponibilidadProvider } from './context/DisponibilidadContext.jsx'
import { NotificacionesProvider } from './context/NotificacionesContext.jsx'

// punto de entrada de toda la app: monta <App /> dentro de todos los
// providers de contexto, para que cualquier pantalla pueda usar
// useAuth/useTours/etc. sin tener que pasarlos a mano
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToursProvider>
          <HorariosProvider>
            <DisponibilidadProvider>
              <NotificacionesProvider>
                <App />
              </NotificacionesProvider>
            </DisponibilidadProvider>
          </HorariosProvider>
        </ToursProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
