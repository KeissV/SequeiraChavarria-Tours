import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useNotificaciones } from '../../context/NotificacionesContext.jsx'

// convierte la fecha de una notificación en un texto corto tipo "Hace 2 h"
function tiempoRelativo(timestamp) {
  const ms = timestamp?.toMillis?.()
  if (!ms) return ''
  const minutos = Math.round((Date.now() - ms) / 60000)
  if (minutos < 1) return 'Ahora'
  if (minutos < 60) return `Hace ${minutos} min`
  const horas = Math.round(minutos / 60)
  if (horas < 24) return `Hace ${horas} h`
  const dias = Math.round(horas / 24)
  if (dias < 30) return `Hace ${dias} d`
  return new Date(ms).toLocaleDateString('es-CR', { day: '2-digit', month: 'short' })
}

// campana de notificaciones del cliente: avisa cuando apruebo o rechazo el
// pago de una reserva (el que crea estos avisos es actualizarEstado en
// context/AdminReservasContext.jsx)
export default function NotifBell() {
  const navigate = useNavigate()
  const { notificaciones, noLeidas, marcarLeida, marcarTodasLeidas } = useNotificaciones()
  const [abierto, setAbierto] = useState(false)

  const abrir = (n) => {
    if (!n.leida) marcarLeida(n.id)
    setAbierto(false)
    navigate('/mis-reservas')
  }

  return (
    <div className="navbar__notif">
      <button
        type="button"
        className="navbar__bell"
        aria-label="Notificaciones"
        onClick={() => setAbierto((v) => !v)}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
      >
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 3.5 1 5 2 6H4c1-1 2-2.5 2-6Z" />
          <path d="M9.5 18a2.5 2.5 0 0 0 5 0" />
        </svg>
        {noLeidas > 0 && <span className="navbar__notif-badge">{noLeidas > 9 ? '9+' : noLeidas}</span>}
      </button>

      {abierto && (
        <div className="navbar__dropdown navbar__notif-panel">
          <div className="navbar__notif-head">
            <strong>Notificaciones</strong>
            {noLeidas > 0 && (
              <button type="button" className="navbar__notif-marcar-todas" onClick={marcarTodasLeidas}>
                Marcar todas como leídas
              </button>
            )}
          </div>

          {notificaciones.length === 0 ? (
            <div className="navbar__notif-vacio">
              <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 3.5 1 5 2 6H4c1-1 2-2.5 2-6Z" />
                <path d="M9.5 18a2.5 2.5 0 0 0 5 0" />
              </svg>
              <p>No tenés notificaciones.</p>
            </div>
          ) : (
            <div className="navbar__notif-lista">
              {notificaciones.slice(0, 8).map((n) => (
                <button
                  key={n.id}
                  type="button"
                  className={`navbar__notif-item ${n.leida ? '' : 'is-nueva'}`}
                  onClick={() => abrir(n)}
                >
                  <span className={`navbar__notif-dot ${n.tipo === 'pago_confirmado' ? 'is-exito' : 'is-cancelacion'}`} />
                  <span className="navbar__notif-texto">
                    <span className="navbar__notif-mensaje">{n.mensaje}</span>
                    <span className="navbar__notif-tiempo">{tiempoRelativo(n.creado)}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
