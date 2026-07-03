import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import ConfirmModal from './ConfirmModal.jsx'

// envuelve las rutas que solo se pueden ver con sesión iniciada (reservar,
// pago, mis reservas). si todavía no sé si hay sesión, no muestro nada para
// evitar el parpadeo hacia /login. si no hay usuario, muestro un modal
// explicando por qué antes de mandarlo a iniciar sesión (o lo devuelvo al
// inicio si cancela) — mejor eso que redirigirlo de golpe sin avisar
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
