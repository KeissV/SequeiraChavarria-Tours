import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminReservas } from '../../context/AdminReservasContext.jsx'
import { ESTADO_INFO } from '../../data/adminReservas.js'
import { IconPlus, IconFilter, IconEye } from '../../components/admin/AdminIcons.jsx'
import './AdminReservas.css'

const PAGE_SIZE = 10

// una reserva cancelada le debe plata al cliente si le tocaba reembolso y
// todavía no la marqué como devuelta (ver AdminReservaDetalle.jsx)
function tieneReembolsoPendiente(r) {
  return r.estado === 'cancelada' && r.reembolsoPorcentaje > 0 && !r.reembolsoProcesado
}

// lista de todas las reservas del sistema, con filtros (estado, fecha,
// búsqueda) y paginado de a 10 para no cargar todo de un solo golpe
export default function AdminReservas() {
  const { reservas } = useAdminReservas()
  const navigate = useNavigate()
  const [panelFiltroAbierto, setPanelFiltroAbierto] = useState(false)
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [filtroFechaDesde, setFiltroFechaDesde] = useState('')
  const [filtroFechaHasta, setFiltroFechaHasta] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [visibles, setVisibles] = useState(PAGE_SIZE)

  const limpiarFiltros = () => {
    setFiltroEstado('todos')
    setFiltroFechaDesde('')
    setFiltroFechaHasta('')
    setBusqueda('')
    setVisibles(PAGE_SIZE)
  }

  const reservasFiltradas = reservas.filter((r) => {
    if (filtroEstado !== 'todos' && r.estado !== filtroEstado) return false
    // r.fecha viene como "AAAA-MM-DD", igual que un <input type="date">, así
    // que la puedo comparar directo como texto sin convertir a Date
    if (filtroFechaDesde && (!r.fecha || r.fecha < filtroFechaDesde)) return false
    if (filtroFechaHasta && (!r.fecha || r.fecha > filtroFechaHasta)) return false
    const q = busqueda.trim().toLowerCase()
    if (q && !`${r.nombre} ${r.tourNombre}`.toLowerCase().includes(q)) return false
    return true
  })

  const reservasVisibles = reservasFiltradas.slice(0, visibles)

  return (
    <div className="admin-reservas">
      <div className="admin-page-head">
        <div>
          <h1>Gestión de Reservas</h1>
          <p>Administra y supervisa todas las reservas de tours.</p>
        </div>
        <div className="admin-page-head__actions">
          <button type="button" className="btn-admin btn-admin--primary" onClick={() => navigate('/admin/reservas/nueva')}>
            <IconPlus />
            Nueva Reserva
          </button>
          <button
            type="button"
            className="btn-admin btn-admin--outline"
            onClick={() => setPanelFiltroAbierto((v) => !v)}
          >
            <IconFilter />
            Filtrar
          </button>
        </div>
      </div>

      {panelFiltroAbierto && (
        <section className="admin-card admin-filtro-panel">
          <div className="admin-card__body admin-filtro-panel__body">
            <label className="admin-filtro-panel__campo">
              Buscar por cliente o tour
              <input
                type="text"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value)
                  setVisibles(PAGE_SIZE)
                }}
                placeholder="Ej. Ana Rojas, Snorkel..."
              />
            </label>
            <label className="admin-filtro-panel__campo">
              Estado
              <select
                value={filtroEstado}
                onChange={(e) => {
                  setFiltroEstado(e.target.value)
                  setVisibles(PAGE_SIZE)
                }}
              >
                <option value="todos">Todos</option>
                <option value="pendiente">Pendiente de pago</option>
                <option value="comprobante_pendiente">Comprobante en revisión</option>
                <option value="pagado">Confirmada</option>
                <option value="cancelada">Cancelada</option>
              </select>
            </label>
            <label className="admin-filtro-panel__campo">
              Fecha del tour — desde
              <input
                type="date"
                value={filtroFechaDesde}
                onChange={(e) => {
                  setFiltroFechaDesde(e.target.value)
                  setVisibles(PAGE_SIZE)
                }}
              />
            </label>
            <label className="admin-filtro-panel__campo">
              Fecha del tour — hasta
              <input
                type="date"
                value={filtroFechaHasta}
                onChange={(e) => {
                  setFiltroFechaHasta(e.target.value)
                  setVisibles(PAGE_SIZE)
                }}
              />
            </label>
            <button type="button" className="btn-admin btn-admin--outline admin-filtro-panel__limpiar" onClick={limpiarFiltros}>
              Limpiar filtros
            </button>
          </div>
        </section>
      )}

      <section className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Tour</th>
                <th>Fecha / Hora</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {reservasVisibles.map((r) => {
                const estado = ESTADO_INFO[r.estado] || { label: r.estado?.toUpperCase() || '—', className: 'is-pendiente' }
                return (
                  <tr key={r.id} className="is-clickable" onClick={() => navigate(`/admin/reservas/${r.id}`)}>
                    <td data-label="Cliente">{r.nombre}</td>
                    <td data-label="Tour">{r.tourNombre}</td>
                    <td data-label="Fecha / Hora">
                      <span>
                        {r.fecha} <span className="admin-table__muted">{r.horario}</span>
                      </span>
                    </td>
                    <td data-label="Estado">
                      <span className={`admin-badge ${estado.className}`}>{estado.label}</span>
                      {tieneReembolsoPendiente(r) && (
                        <span className="admin-badge is-pendiente admin-reservas__reembolso-tag">Debe reembolso</span>
                      )}
                    </td>
                    <td data-label="Acciones">
                      <button
                        type="button"
                        className="admin-table__view"
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/admin/reservas/${r.id}`)
                        }}
                      >
                        <IconEye />
                        Ver
                      </button>
                    </td>
                  </tr>
                )
              })}

              {reservasFiltradas.length === 0 && (
                <tr>
                  <td colSpan={5} className="admin-empty">
                    {reservas.length === 0 ? 'Todavía no hay reservas registradas.' : 'Ninguna reserva coincide con ese filtro.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {visibles < reservasFiltradas.length && (
          <div className="admin-card__footer">
            <button type="button" className="btn-admin btn-admin--outline" onClick={() => setVisibles((v) => v + PAGE_SIZE)}>
              Cargar más reservas
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
