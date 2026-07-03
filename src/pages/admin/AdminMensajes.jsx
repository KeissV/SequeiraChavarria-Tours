import { useState } from 'react'
import { useAdminMensajes } from '../../context/AdminMensajesContext.jsx'
import { DIAS_RETENCION_MENSAJE_LEIDO } from '../../utils/limpieza.js'
import { IconTrash } from '../../components/admin/AdminIcons.jsx'
import './AdminMensajes.css'

// convierte la fecha de Firestore a un texto legible con hora incluida
function formatFecha(timestamp) {
  if (!timestamp?.toDate) return '—'
  return timestamp.toDate().toLocaleDateString('es-CR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// bandeja de mensajes de contacto: lista, marca como leído al abrir, y deja
// filtrar entre todos o solo los que faltan por leer
export default function AdminMensajes() {
  const { mensajes, loading, noLeidos, marcarLeido, marcarTodosLeidos, eliminarMensaje } = useAdminMensajes()
  const [abiertoId, setAbiertoId] = useState(null)
  const [filtro, setFiltro] = useState('todos')

  const visibles = filtro === 'no_leidos' ? mensajes.filter((m) => !m.leido) : mensajes

  const toggleAbierto = (mensaje) => {
    const abrir = abiertoId !== mensaje.id
    setAbiertoId(abrir ? mensaje.id : null)
    if (abrir && !mensaje.leido) marcarLeido(mensaje.id)
  }

  const eliminar = (mensaje) => {
    if (window.confirm(`¿Eliminar el mensaje de ${mensaje.nombre}?`)) {
      eliminarMensaje(mensaje.id)
    }
  }

  return (
    <div className="admin-mensajes">
      <div className="admin-page-head">
        <div>
          <h1>Mensajes de Contacto</h1>
          <p>
            Consultas enviadas desde el formulario de Contacto del sitio. Los mensajes leídos se eliminan solos
            después de {DIAS_RETENCION_MENSAJE_LEIDO} días — los que no has leído se conservan sin importar cuánto
            tiempo pase.
          </p>
        </div>
        <div className="admin-page-head__actions">
          <select
            className="admin-mensajes__filtro"
            value={filtro}
            onChange={(e) => setFiltro(e.target.value)}
          >
            <option value="todos">Todos ({mensajes.length})</option>
            <option value="no_leidos">Sin leer ({noLeidos})</option>
          </select>
          {noLeidos > 0 && (
            <button type="button" className="btn-admin btn-admin--outline" onClick={marcarTodosLeidos}>
              Marcar todos como leídos
            </button>
          )}
        </div>
      </div>

      <section className="admin-card">
        <div className="admin-mensajes__lista">
          {visibles.map((m) => (
            <article key={m.id} className={`admin-mensaje ${m.leido ? '' : 'is-no-leido'}`}>
              <button type="button" className="admin-mensaje__resumen" onClick={() => toggleAbierto(m)}>
                {!m.leido && <span className="admin-mensaje__punto" aria-hidden="true" />}
                <div className="admin-mensaje__info">
                  <strong>{m.nombre}</strong>
                  <span className="admin-mensaje__asunto">{m.asunto}</span>
                </div>
                {!m.leido && <span className="admin-badge is-pendiente admin-mensaje__badge">Nuevo</span>}
                <span className="admin-mensaje__fecha">{formatFecha(m.creado)}</span>
              </button>

              {abiertoId === m.id && (
                <div className="admin-mensaje__detalle">
                  <p className="admin-mensaje__correo">
                    <a href={`mailto:${m.correo}`}>{m.correo}</a>
                  </p>
                  <p className="admin-mensaje__texto">{m.mensaje}</p>
                  <button type="button" className="btn-admin btn-admin--danger-outline btn-admin--sm" onClick={() => eliminar(m)}>
                    <IconTrash />
                    Eliminar
                  </button>
                </div>
              )}
            </article>
          ))}

          {!loading && visibles.length === 0 && (
            <p className="admin-empty">
              {mensajes.length === 0 ? 'Todavía no llegaron mensajes de contacto.' : 'No hay mensajes sin leer.'}
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
