import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTours } from '../../context/ToursContext.jsx'
import { useHorarios } from '../../context/HorariosContext.jsx'
import { CATEGORIAS_TOUR } from '../../data/adminTours.js'
import {
  IconClock,
  IconPlus,
  IconFilter,
  IconEdit,
  IconBan,
  IconCheckCircle,
  IconClose,
  IconTrash,
} from '../../components/admin/AdminIcons.jsx'
import './AdminTours.css'

// gestión de tours: la grilla de tarjetas con cada tour, filtros por
// categoría/estado, y el panel para administrar las horas de salida
// compartidas entre todos los tours
export default function AdminTours() {
  const { tours, toggleActivo, eliminarTour } = useTours()
  const { horas, agregarHora, quitarHora } = useHorarios()
  const navigate = useNavigate()
  const [panelHorariosAbierto, setPanelHorariosAbierto] = useState(false)
  const [nuevaHora, setNuevaHora] = useState('')
  const [panelFiltroAbierto, setPanelFiltroAbierto] = useState(false)
  const [filtroCategoria, setFiltroCategoria] = useState('todas')
  const [filtroEstado, setFiltroEstado] = useState('todos')

  const handleAgregarHora = (e) => {
    e.preventDefault()
    if (!nuevaHora) return
    const [h, m] = nuevaHora.split(':').map(Number)
    const periodo = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 === 0 ? 12 : h % 12
    const etiqueta = `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${periodo}`
    if (!horas.includes(etiqueta)) agregarHora(etiqueta)
    setNuevaHora('')
  }

  const handleEliminar = (tour) => {
    if (window.confirm(`¿Eliminar el tour "${tour.nombre}"? Esta acción no se puede deshacer.`)) {
      eliminarTour(tour.id)
    }
  }

  const limpiarFiltros = () => {
    setFiltroCategoria('todas')
    setFiltroEstado('todos')
  }

  const toursFiltrados = tours.filter((t) => {
    if (filtroCategoria !== 'todas' && t.categoria !== filtroCategoria) return false
    if (filtroEstado === 'activo' && !t.activo) return false
    if (filtroEstado === 'inactivo' && t.activo) return false
    return true
  })

  return (
    <div className="admin-tours">
      <div className="admin-page-head">
        <div>
          <h1>Gestión de Tours</h1>
          <p>Administra y actualiza la información de los recorridos ofrecidos.</p>
        </div>
        <div className="admin-page-head__actions">
          <button
            type="button"
            className="btn-admin btn-admin--outline"
            onClick={() => setPanelHorariosAbierto((v) => !v)}
          >
            <IconClock />
            Horarios
          </button>
          <button type="button" className="btn-admin btn-admin--primary" onClick={() => navigate('/admin/tours/nuevo')}>
            <IconPlus />
            Crear Tour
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
              Categoría
              <select value={filtroCategoria} onChange={(e) => setFiltroCategoria(e.target.value)}>
                <option value="todas">Todas</option>
                {CATEGORIAS_TOUR.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-filtro-panel__campo">
              Estado
              <select value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
                <option value="todos">Todos</option>
                <option value="activo">Activo</option>
                <option value="inactivo">Inactivo</option>
              </select>
            </label>
            <button type="button" className="btn-admin btn-admin--outline admin-filtro-panel__limpiar" onClick={limpiarFiltros}>
              Limpiar filtros
            </button>
          </div>
        </section>
      )}

      {panelHorariosAbierto && (
        <section className="admin-card admin-horarios-panel">
          <div className="admin-card__head">
            <h3>Gestionar Horas de Salida</h3>
            <button
              type="button"
              className="admin-horarios-panel__cerrar"
              onClick={() => setPanelHorariosAbierto(false)}
              aria-label="Cerrar"
            >
              <IconClose />
            </button>
          </div>
          <div className="admin-card__body">
            <p className="admin-horarios-panel__hint">
              Estas horas son las mismas para todos los tours y aparecen al reservar.
            </p>
            <div className="admin-horarios-panel__chips">
              {horas.map((h) => (
                <span className="admin-horarios-chip" key={h}>
                  {h}
                  <button type="button" onClick={() => quitarHora(h)} aria-label={`Quitar ${h}`}>
                    <IconClose />
                  </button>
                </span>
              ))}
              {horas.length === 0 && <span className="admin-horarios-panel__vacio">Todavía no hay horas configuradas.</span>}
            </div>
            <form className="admin-horarios-panel__form" onSubmit={handleAgregarHora}>
              <input
                type="time"
                value={nuevaHora}
                onChange={(e) => setNuevaHora(e.target.value)}
                aria-label="Nueva hora de salida"
              />
              <button type="submit" className="btn-admin btn-admin--primary" disabled={!nuevaHora}>
                Agregar
              </button>
            </form>
          </div>
        </section>
      )}

      {toursFiltrados.length === 0 && (
        <p className="admin-empty">Ningún tour coincide con ese filtro.</p>
      )}

      <div className="admin-tours-grid">
        {toursFiltrados.map((tour) => (
          <article className="admin-tour-card" key={tour.id}>
            <div className="admin-tour-card__media">
              <img src={tour.imagen} alt={tour.nombre} />
            </div>
            <div className="admin-tour-card__body">
              <div className="admin-tour-card__top">
                <div>
                  <h3>{tour.nombre}</h3>
                  <span className="admin-tour-card__duracion">{tour.duracionHoras} Horas</span>
                </div>
                <span className={`admin-badge ${tour.activo ? 'is-confirmado' : 'is-cancelada'}`}>
                  {tour.activo ? 'ACTIVO' : 'INACTIVO'}
                </span>
              </div>

              <p className="admin-tour-card__precio">
                ${tour.precioBase} <span>(1–{tour.personasBase} pers.)</span>
              </p>

              <div className="admin-tour-card__actions">
                <button type="button" className="btn-admin btn-admin--outline" onClick={() => navigate(`/admin/tours/${tour.id}/editar`)}>
                  <IconEdit />
                  Editar
                </button>
                <button
                  type="button"
                  className={`btn-admin ${tour.activo ? 'btn-admin--danger-outline' : 'btn-admin--outline btn-admin--habilitar'}`}
                  onClick={() => toggleActivo(tour.id)}
                >
                  {tour.activo ? <IconBan /> : <IconCheckCircle />}
                  {tour.activo ? 'Deshabilitar' : 'Habilitar'}
                </button>
                <button
                  type="button"
                  className="btn-admin btn-admin--danger-outline btn-admin--eliminar"
                  onClick={() => handleEliminar(tour)}
                  aria-label={`Eliminar ${tour.nombre}`}
                >
                  <IconTrash />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
