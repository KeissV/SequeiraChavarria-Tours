import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminReservas } from '../../context/AdminReservasContext.jsx'
import { ESTADO_INFO } from '../../data/adminReservas.js'
import { montoRealDeReserva } from '../../utils/reportes.js'
import {
  IconClipboard,
  IconCheckCircle,
  IconFlag,
  IconCalendar,
  IconDollar,
} from '../../components/admin/AdminIcons.jsx'
import './AdminDashboard.css'

// fecha de hoy en formato "AAAA-MM-DD", para comparar contra reserva.fecha
function hoyISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// cantidad de lanchas disponibles por día (ver src/scripts/seedFirestore.js),
// solo la uso acá para mostrar "X / máximo" tours del día
const LANCHAS_DISPONIBLES = 2

// panel principal del admin: tarjetas con los números del día/mes, los
// próximos tours agendados, y el gráfico de ingresos por tour
export default function AdminDashboard() {
  const { reservas } = useAdminReservas()
  const navigate = useNavigate()
  const hoy = hoyISO()
  const mesActual = hoy.slice(0, 7)

  const proximosTours = useMemo(
    () =>
      reservas
        .filter((r) => r.estado !== 'cancelada' && r.fecha >= hoy)
        .sort((a, b) => (a.fecha > b.fecha ? 1 : -1))
        .slice(0, 4),
    [reservas, hoy]
  )

  const stats = useMemo(() => {
    const pendientes = reservas.filter((r) => r.estado === 'pendiente' || r.estado === 'comprobante_pendiente').length
    const confirmadas = reservas.filter((r) => r.estado === 'pagado').length
    const toursHoy = reservas.filter((r) => r.fecha === hoy && r.estado !== 'cancelada').length
    const proximos = reservas.filter((r) => r.fecha >= hoy && r.estado !== 'cancelada').length
    const ingresosMes = reservas
      .filter((r) => r.fecha?.startsWith(mesActual))
      .reduce((sum, r) => sum + montoRealDeReserva(r), 0)

    return { pendientes, confirmadas, toursHoy, proximos, ingresosMes }
  }, [reservas, hoy, mesActual])

  const ingresosPorTour = useMemo(() => {
    const porTour = new Map()
    reservas.forEach((r) => {
      const monto = montoRealDeReserva(r)
      if (monto <= 0) return
      const nombre = r.tourNombre || 'Otro'
      porTour.set(nombre, (porTour.get(nombre) || 0) + monto)
    })
    return [...porTour.entries()].map(([tour, monto]) => ({ tour, monto })).sort((a, b) => b.monto - a.monto)
  }, [reservas])

  const maxIngreso = Math.max(1, ...ingresosPorTour.map((i) => i.monto))

  const statCards = [
    { label: 'Pendientes', valor: stats.pendientes, icon: IconClipboard, tono: 'red' },
    { label: 'Confirmadas', valor: stats.confirmadas, icon: IconCheckCircle, tono: 'teal' },
    {
      label: 'Tours de Hoy',
      valor: stats.toursHoy,
      nota: `Máximo diario: ${LANCHAS_DISPONIBLES}`,
      icon: IconFlag,
      tono: 'gray',
    },
    { label: 'Próximos', valor: stats.proximos, icon: IconCalendar, tono: 'teal-outline' },
  ]

  return (
    <div className="admin-dashboard">
      <div className="admin-page-head">
        <h1>Resumen General</h1>
      </div>

      <div className="admin-stats-grid">
        {statCards.map((s) => (
          <div className="admin-stat-card" key={s.label}>
            <span className={`admin-stat-card__icon admin-stat-card__icon--${s.tono}`}>
              <s.icon />
            </span>
            <span className="admin-stat-card__label">{s.label}</span>
            <strong className="admin-stat-card__value">{s.valor}</strong>
            {s.nota && <span className="admin-stat-card__nota">{s.nota}</span>}
          </div>
        ))}

        <div className="admin-stat-card admin-stat-card--highlight">
          <span className="admin-stat-card__icon admin-stat-card__icon--white">
            <IconDollar />
          </span>
          <span className="admin-stat-card__label">Ingresos del Mes</span>
          <strong className="admin-stat-card__value">${stats.ingresosMes.toLocaleString('en-US')}</strong>
        </div>
      </div>

      <div className="admin-dashboard__grid">
        <section className="admin-card admin-dashboard__tours">
          <div className="admin-card__head">
            <h2>Próximos Tours</h2>
            <button type="button" className="admin-card__link admin-card__link--btn" onClick={() => navigate('/admin/reservas')}>
              Ver calendario completo
            </button>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tour</th>
                  <th>Cliente</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {proximosTours.map((r) => {
                  const estado = ESTADO_INFO[r.estado] || { label: r.estado?.toUpperCase() || '—', className: 'is-pendiente' }
                  return (
                    <tr key={r.id} className="is-clickable" onClick={() => navigate(`/admin/reservas/${r.id}`)}>
                      <td>
                        {r.fecha}
                        <br />
                        <span className="admin-table__muted">{r.horario}</span>
                      </td>
                      <td>{r.tourNombre}</td>
                      <td>{r.nombre}</td>
                      <td>
                        <span className={`admin-badge ${estado.className}`}>{estado.label}</span>
                      </td>
                    </tr>
                  )
                })}

                {proximosTours.length === 0 && (
                  <tr>
                    <td colSpan={4} className="admin-empty">
                      No hay tours próximos todavía.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="admin-card admin-dashboard__ingresos">
          <div className="admin-card__head">
            <h3>Ingresos por Tour</h3>
          </div>
          <div className="admin-ingresos-list">
            {ingresosPorTour.map((item) => (
              <div className="admin-ingresos-item" key={item.tour}>
                <div className="admin-ingresos-item__row">
                  <span>{item.tour}</span>
                  <strong>${item.monto.toLocaleString('en-US')}</strong>
                </div>
                <div className="admin-ingresos-item__bar">
                  <div
                    className="admin-ingresos-item__bar-fill"
                    style={{ width: `${(item.monto / maxIngreso) * 100}%` }}
                  />
                </div>
              </div>
            ))}

            {ingresosPorTour.length === 0 && <p className="admin-ingresos-nota">Todavía no hay reservas pagadas.</p>}
          </div>
          <p className="admin-ingresos-nota">Incluye reservas confirmadas y canceladas que retuvieron parte o todo el pago</p>
        </aside>
      </div>
    </div>
  )
}
