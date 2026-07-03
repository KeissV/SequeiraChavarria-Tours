import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'

// Envuelve las rutas de /admin/*. Solo deja pasar a usuarios con sesión
// iniciada Y perfil de Firestore con rol "admin". Mientras no sepamos si
// hay sesión, o mientras el perfil aún no llegó de Firestore, no mostramos
// nada para evitar un parpadeo del panel de admin.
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
