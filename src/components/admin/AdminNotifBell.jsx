import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminReservas } from '../../context/AdminReservasContext.jsx'
import { useAdminMensajes } from '../../context/AdminMensajesContext.jsx'
import { IconBell } from './AdminIcons.jsx'
import './AdminNotifBell.css'

// Notificaciones reales (no simuladas): mensajes de contacto sin leer y
// reservas pendientes de confirmar, ambas ya cargadas por sus contexts.
// Solo avisa mientras el admin tiene la pestaña abierta (no hay correo ni
// push sin un backend propio, ver conversación con el usuario).
export default function AdminNotifBell() {
  const navigate = useNavigate()
  const { reservas } = useAdminReservas()
  const { noLeidos } = useAdminMensajes()
  const [abierto, setAbierto] = useState(false)

  const pendientes = reservas.filter((r) => r.estado === 'pendiente' || r.estado === 'comprobante_pendiente')
  const totalAvisos = pendientes.length + noLeidos

  const ir = (ruta) => {
    navigate(ruta)
    setAbierto(false)
  }

  return (
    <div className="admin-notif">
      <button
        type="button"
        className="admin-topbar__icon-btn"
        aria-label="Notificaciones"
        onClick={() => setAbierto((v) => !v)}
        onBlur={() => setTimeout(() => setAbierto(false), 150)}
      >
        <IconBell />
        {totalAvisos > 0 && <span className="admin-notif__badge">{totalAvisos > 9 ? '9+' : totalAvisos}</span>}
      </button>

      {abierto && (
        <div className="admin-notif__panel">
          {totalAvisos === 0 && <p className="admin-notif__vacio">No tenés notificaciones nuevas.</p>}

          {noLeidos > 0 && (
            <button type="button" className="admin-notif__item" onClick={() => ir('/admin/mensajes')}>
              <strong>{noLeidos}</strong> mensaje{noLeidos === 1 ? '' : 's'} de contacto sin leer
            </button>
          )}

          {pendientes.length > 0 && (
            <button type="button" className="admin-notif__item" onClick={() => ir('/admin/reservas')}>
              <strong>{pendientes.length}</strong> reserva{pendientes.length === 1 ? '' : 's'} pendiente
              {pendientes.length === 1 ? '' : 's'} de confirmar
            </button>
          )}
        </div>
      )}
    </div>
  )
}
