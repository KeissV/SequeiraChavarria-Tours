import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

// envuelve todas las rutas de /admin/*. solo deja pasar si hay sesión Y el
// perfil de Firestore dice rol "admin". mientras no sé si hay sesión, o
// mientras el perfil no ha llegado todavía, no muestro nada — así evito que
// el panel de admin parpadee un instante antes de mandar a /login
export default function AdminRoute({ children }) {
  const { user, perfil, loading, perfilLoading } = useAuth()
  const location = useLocation()

  if (loading || (user && perfilLoading)) {
    return null
  }

  if (!user || perfil?.rol !== 'admin') {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }

  return children
}
