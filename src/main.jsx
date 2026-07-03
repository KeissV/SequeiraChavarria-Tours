import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ToursProvider } from './context/ToursContext.jsx'
import { HorariosProvider } from './context/HorariosContext.jsx'
import { LanchasProvider } from './context/LanchasContext.jsx'
import { DisponibilidadProvider } from './context/DisponibilidadContext.jsx'
import { NotificacionesProvider } from './context/NotificacionesContext.jsx'

// punto de entrada de toda la app: monta <App /> dentro de todos los
// providers de contexto, para que cualquier pantalla pueda usar
// useAuth/useTours/etc. sin tener que pasarlos a mano. LanchasProvider va
// antes que DisponibilidadProvider porque el cupo de cada día depende de
// cuántas lanchas están activas
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ToursProvider>
          <HorariosProvider>
            <LanchasProvider>
              <DisponibilidadProvider>
                <NotificacionesProvider>
                  <App />
                </NotificacionesProvider>
              </DisponibilidadProvider>
            </LanchasProvider>
          </HorariosProvider>
        </ToursProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
