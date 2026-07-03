import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminReservas } from '../../context/AdminReservasContext.jsx'
import { ESTADO_INFO } from '../../data/adminReservas.js'
import { IconPlus, IconFilter, IconEye } from '../../components/admin/AdminIcons.jsx'
import './AdminReservas.css'

const PAGE_SIZE = 10

export default function AdminReservas() {
  const { reservas } = useAdminReservas()
  const navigate = useNavigate()
  const [panelFiltroAbierto, setPanelFiltroAbierto] = useState(false)
  const [filtroEstado, setFiltroEstado] = useState('todos')
  const [busqueda, setBusqueda] = useState('')
  const [visibles, setVisibles] = useState(PAGE_SIZE)

  const reservasFiltradas = reservas.filter((r) => {
    if (filtroEstado !== 'todos' && r.estado !== filtroEstado) return false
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
