import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import ConfirmModal from './ConfirmModal.jsx'

// Envuelve rutas que solo pueden verse con sesión iniciada (reservar, pago,
// mis reservas). Si aún no sabemos si hay sesión, no mostramos nada para
// evitar un parpadeo hacia /login. Si no hay usuario, muestra un modal
// explicando por qué antes de mandarlo a iniciar sesión (o lo devuelve al
// inicio si cancela), en vez de redirigir de golpe sin avisar.
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (loading) {
    return null
  }

  if (!user) {
    const from = location.pathname + location.search
    return (
      <ConfirmModal
        open
        title="Iniciá sesión para continuar"
        message="Esta sección solo está disponible con una cuenta iniciada. Iniciá sesión o registrate para continuar."
        confirmLabel="Iniciar sesión"
        cancelLabel="Volver al inicio"
        onCancel={() => navigate('/', { replace: true })}
        onConfirm={() => navigate('/login', { replace: true, state: { from } })}
      />
    )
  }

  return children
}
