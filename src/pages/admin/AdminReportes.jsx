import { useState } from 'react'
import { useTours } from '../../context/ToursContext.jsx'
import { useAdminReservas } from '../../context/AdminReservasContext.jsx'
import { generarReporteFinanciero, generarReporteEstadisticas } from '../../utils/reportes.js'
import { IconCard, IconBarChart, IconDocument } from '../../components/admin/AdminIcons.jsx'
import './AdminReportes.css'

const METODOS_PAGO = ['Todos los métodos', 'Transferencia', 'SINPE Móvil', 'Efectivo']

// pantalla de reportes: dos formularios de filtros (financiero y
// estadísticas) que arman y descargan un PDF con utils/reportes.js
export default function AdminReportes() {
  const { tours } = useTours()
  const { reservas } = useAdminReservas()
  const opcionesTour = ['Todos los tours', ...tours.map((t) => t.nombre)]

  const [financiero, setFinanciero] = useState({ mesAno: '', tipoTour: opcionesTour[0], metodoPago: METODOS_PAGO[0] })
  const [estadisticas, setEstadisticas] = useState({ mesAno: '', tipoTour: opcionesTour[0] })
  const [generandoFinanciero, setGenerandoFinanciero] = useState(false)
  const [generandoEstadisticas, setGenerandoEstadisticas] = useState(false)
  const [errorFinanciero, setErrorFinanciero] = useState('')
  const [errorEstadisticas, setErrorEstadisticas] = useState('')

  const exportarFinanciero = async (e) => {
    e.preventDefault()
    if (!financiero.mesAno) {
      setErrorFinanciero('Seleccioná un mes para generar el reporte.')
      return
    }
    setErrorFinanciero('')
    setGenerandoFinanciero(true)
    try {
      await generarReporteFinanciero({
        reservas,
        mesAno: financiero.mesAno,
        tipoTour: financiero.tipoTour,
        metodoPago: financiero.metodoPago,
      })
    } catch (err) {
      console.error('Error al generar el reporte financiero:', err)
      setErrorFinanciero('No se pudo generar el PDF. Intenta de nuevo.')
    } finally {
      setGenerandoFinanciero(false)
    }
  }

  const exportarEstadisticas = async (e) => {
    e.preventDefault()
    if (!estadisticas.mesAno) {
      setErrorEstadisticas('Seleccioná un mes para generar el reporte.')
      return
    }
    setErrorEstadisticas('')
    setGenerandoEstadisticas(true)
    try {
      await generarReporteEstadisticas({
        reservas,
        mesAno: estadisticas.mesAno,
        tipoTour: estadisticas.tipoTour,
      })
    } catch (err) {
      console.error('Error al generar las estadísticas:', err)
      setErrorEstadisticas('No se pudo generar el PDF. Intenta de nuevo.')
    } finally {
      setGenerandoEstadisticas(false)
    }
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
            Resumen de ingresos, métodos de pago y rendimiento económico. Cuenta las reservas hechas ese mes (no las
            que salgan ese mes).
          </p>

          <div className="admin-field">
            <label htmlFor="financiero-mes">Mes en que se reservó</label>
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

          {errorFinanciero && <p className="form-note form-note--error">{errorFinanciero}</p>}

          <button type="submit" className="btn-admin btn-admin--primary btn-admin--block" disabled={generandoFinanciero}>
            <IconDocument width="17" height="17" />
            {generandoFinanciero ? 'Generando…' : 'Exportar PDF'}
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

          {errorEstadisticas && <p className="form-note form-note--error">{errorEstadisticas}</p>}

          <button type="submit" className="btn-admin btn-admin--primary btn-admin--block" disabled={generandoEstadisticas}>
            <IconDocument width="17" height="17" />
            {generandoEstadisticas ? 'Generando…' : 'Exportar PDF'}
          </button>
        </form>
      </div>
    </div>
  )
}
