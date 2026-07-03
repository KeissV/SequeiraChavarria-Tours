import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAdminReservas } from '../../context/AdminReservasContext.jsx'
import { ESTADO_INFO } from '../../data/adminReservas.js'
import { IconArrowLeft, IconDocument, IconExpand } from '../../components/admin/AdminIcons.jsx'
import './AdminReservaDetalle.css'

export default function AdminReservaDetalle() {
  const { id } = useParams()
  const { getReserva, actualizarEstado } = useAdminReservas()
  const navigate = useNavigate()
  const reserva = getReserva(id)

  if (!reserva) {
    return (
      <div className="admin-reserva-detalle">
        <Link to="/admin/reservas" className="admin-back-link">
          <IconArrowLeft /> Volver
        </Link>
        <div className="admin-card admin-empty">No encontramos esta reserva. Puede que ya haya sido eliminada.</div>
      </div>
    )
  }

  const estado = ESTADO_INFO[reserva.estado] || { label: reserva.estado?.toUpperCase() || '—', className: 'is-pendiente' }
  const esPendiente = reserva.estado === 'pendiente' || reserva.estado === 'comprobante_pendiente'

  const cambiarEstado = (nuevoEstado) => {
    actualizarEstado(reserva.id, nuevoEstado)
    if (nuevoEstado === 'cancelada') {
      navigate('/admin/reservas')
    }
  }

  return (
    <div className="admin-reserva-detalle">
      <Link to="/admin/reservas" className="admin-back-link">
        <IconArrowLeft /> Volver
      </Link>

      <div className="admin-detalle__title">
        <h1>Detalle de la Reserva #{reserva.id}</h1>
        <span className={`admin-badge ${estado.className}`}>{estado.label}</span>
      </div>

      <div className="admin-detalle__grid">
        <div className="admin-detalle__main">
          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Datos del Cliente</h3>
            </div>
            <div className="admin-detalle__fields admin-detalle__fields--2">
              <Campo label="Nombre" valor={reserva.nombre} />
              <Campo label="Cédula / Dimex" valor={reserva.cedula || '—'} />
              <Campo label="Correo Electrónico" valor={reserva.correo} />
              <Campo label="Teléfono" valor={reserva.telefono} />
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Detalles del Tour</h3>
            </div>
            <div className="admin-detalle__fields admin-detalle__fields--4">
              <Campo label="Tour" valor={reserva.tourNombre} />
              <Campo label="Fecha" valor={reserva.fecha} />
              <Campo label="Hora" valor={reserva.horario} />
              <Campo label="Personas" valor={reserva.personas} />
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Detalles de Pago</h3>
            </div>
            <div className="admin-detalle__fields admin-detalle__fields--2">
              <Campo label="Método" valor={reserva.metodoPago} />
              <Campo label="Monto Total" valor={`$${Number(reserva.total || 0).toFixed(2)}`} destacado />
            </div>
          </section>
        </div>

        <aside className="admin-card admin-detalle__comprobante">
          <div className="admin-card__head">
            <h3>Comprobante</h3>
          </div>
          <div className="admin-detalle__comprobante-box">
            <IconDocument />
            <p>
              {reserva.referenciaTransferencia
                ? `Referencia de transferencia: ${reserva.referenciaTransferencia}`
                : 'El cliente aún no ha subido un comprobante'}
            </p>
          </div>
        </aside>
      </div>

      <div className="admin-detalle__actions">
        <button type="button" className="btn-admin btn-admin--danger-outline" onClick={() => cambiarEstado('cancelada')}>
          Cancelar Reserva
        </button>
        <button
          type="button"
          className="btn-admin btn-admin--danger"
          disabled={!esPendiente}
          onClick={() => cambiarEstado('cancelada')}
        >
          Rechazar Pago
        </button>
        <button
          type="button"
          className="btn-admin btn-admin--primary"
          disabled={!esPendiente}
          onClick={() => cambiarEstado('pagado')}
        >
          Aprobar Pago
        </button>
      </div>
    </div>
  )
}

function Campo({ label, valor, destacado }) {
  return (
    <div className="admin-detalle__field">
      <span className="admin-detalle__field-label">{label}</span>
      <strong className={destacado ? 'admin-detalle__field-value--destacado' : ''}>{valor}</strong>
    </div>
  )
}
