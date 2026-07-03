import { useState } from 'react'
import { useTours } from '../../context/ToursContext.jsx'
import { IconCard, IconBarChart, IconDocument } from '../../components/admin/AdminIcons.jsx'
import './AdminReportes.css'

const METODOS_PAGO = ['Todos los métodos', 'Transferencia', 'SINPE Móvil', 'Tarjeta', 'Efectivo']

export default function AdminReportes() {
  const { tours } = useTours()
  const opcionesTour = ['Todos los tours', ...tours.map((t) => t.nombre)]

  const [financiero, setFinanciero] = useState({ mesAno: '', tipoTour: opcionesTour[0], metodoPago: METODOS_PAGO[0] })
  const [estadisticas, setEstadisticas] = useState({ mesAno: '', tipoTour: opcionesTour[0] })

  // Cuando se conecte Firestore, estos handlers armarán el query con los
  // filtros seleccionados y generarán el PDF a partir del resultado.
  const exportarFinanciero = (e) => {
    e.preventDefault()
  }

  const exportarEstadisticas = (e) => {
    e.preventDefault()
  }

  return (
    <div className="admin-reportes">
      <div className="admin-page-head">
        <div>
          <h1>Gestión de Reportes</h1>
          <p>Seleccione el tipo de reporte que desea generar y exportar.</p>
        </div>
      </div>

      <div className="admin-reportes-grid">
        <form className="admin-report-card" onSubmit={exportarFinanciero}>
          <div className="admin-report-card__head">
            <span className="admin-report-card__icon">
              <IconCard />
            </span>
            <h3>Reporte Financiero</h3>
          </div>
          <p className="admin-report-card__desc">
            Resumen de ingresos, métodos de pago y rendimiento económico.
          </p>

          <div className="admin-field">
            <label htmlFor="financiero-mes">Seleccionar Mes y Año</label>
            <input
              id="financiero-mes"
              type="month"
              value={financiero.mesAno}
              onChange={(e) => setFinanciero((p) => ({ ...p, mesAno: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="financiero-tour">Tipo de tour</label>
            <select
              id="financiero-tour"
              value={financiero.tipoTour}
              onChange={(e) => setFinanciero((p) => ({ ...p, tipoTour: e.target.value }))}
            >
              {opcionesTour.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="admin-field">
            <label htmlFor="financiero-pago">Método de pago</label>
            <select
              id="financiero-pago"
              value={financiero.metodoPago}
              onChange={(e) => setFinanciero((p) => ({ ...p, metodoPago: e.target.value }))}
            >
              {METODOS_PAGO.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn-admin btn-admin--primary btn-admin--block">
            <IconDocument width="17" height="17" />
            Exportar PDF
          </button>
        </form>

        <form className="admin-report-card" onSubmit={exportarEstadisticas}>
          <div className="admin-report-card__head">
            <span className="admin-report-card__icon">
              <IconBarChart />
            </span>
            <h3>Estadísticas de Tours</h3>
          </div>
          <p className="admin-report-card__desc">
            Análisis de participación, tours más populares y flujo de clientes.
          </p>

          <div className="admin-field">
            <label htmlFor="estadisticas-mes">Seleccionar Mes y Año</label>
            <input
              id="estadisticas-mes"
              type="month"
              value={estadisticas.mesAno}
              onChange={(e) => setEstadisticas((p) => ({ ...p, mesAno: e.target.value }))}
            />
          </div>

          <div className="admin-field">
            <label htmlFor="estadisticas-tour">Tipo de tour</label>
            <select
              id="estadisticas-tour"
              value={estadisticas.tipoTour}
              onChange={(e) => setEstadisticas((p) => ({ ...p, tipoTour: e.target.value }))}
            >
              {opcionesTour.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn-admin btn-admin--primary btn-admin--block">
            <IconDocument width="17" height="17" />
            Exportar PDF
          </button>
        </form>
      </div>
    </div>
  )
}
