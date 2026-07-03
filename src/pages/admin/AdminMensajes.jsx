import { useState } from 'react'
import { useAdminMensajes } from '../../context/AdminMensajesContext.jsx'
import { IconTrash } from '../../components/admin/AdminIcons.jsx'
import './AdminMensajes.css'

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

export default function AdminMensajes() {
  const { mensajes, loading, marcarLeido, eliminarMensaje } = useAdminMensajes()
  const [abiertoId, setAbiertoId] = useState(null)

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
          <p>Consultas enviadas desde el formulario de Contacto del sitio.</p>
        </div>
      </div>

      <section className="admin-card">
        <div className="admin-mensajes__lista">
          {mensajes.map((m) => (
            <article key={m.id} className={`admin-mensaje ${m.leido ? '' : 'is-no-leido'}`}>
              <button type="button" className="admin-mensaje__resumen" onClick={() => toggleAbierto(m)}>
                {!m.leido && <span className="admin-mensaje__punto" aria-hidden="true" />}
                <div className="admin-mensaje__info">
                  <strong>{m.nombre}</strong>
                  <span className="admin-mensaje__asunto">{m.asunto}</span>
                </div>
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

          {!loading && mensajes.length === 0 && (
            <p className="admin-empty">Todavía no llegaron mensajes de contacto.</p>
          )}
        </div>
      </section>
    </div>
  )
}
