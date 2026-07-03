import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import TourCard from '../components/tours/TourCard.jsx'
import { useTours } from '../context/ToursContext.jsx'
import { marcarVisitaInicio } from '../utils/reservaDraft.js'
import './Tours.css'

const PAGE_SIZE = 8

// catálogo completo de tours, con paginación, cambio entre vista de
// cuadrícula/lista, y una sección aparte para los tours en promoción
export default function Tours() {
  const { tours } = useTours()

  // el catálogo cuenta como "volver al principio" también: cualquier
  // reserva a medio hacer se invalida en cuanto entra acá
  useEffect(() => {
    marcarVisitaInicio()
  }, [])
  const activos = tours.filter((t) => t.activo !== false)
  // un tour en promoción sale solo en "Promociones", no lo repito en el catálogo general
  const toursActivos = activos.filter((t) => !t.promocion)
  const combos = activos.filter((t) => t.promocion)
  const [vista, setVista] = useState('grid') // 'grid' | 'list'
  const [pagina, setPagina] = useState(1)

  const totalPaginas = Math.max(1, Math.ceil(toursActivos.length / PAGE_SIZE))
  const paginaActual = Math.min(pagina, totalPaginas)
  const paginados = toursActivos.slice((paginaActual - 1) * PAGE_SIZE, paginaActual * PAGE_SIZE)

  return (
    <section className="section tours-page">
      <div className="container">
        <div className="tours-page__head">
          <div>
            <h1>Catálogo de Tours</h1>
            <p>Explorá la biodiversidad única del pacífico sur con nuestros guías expertos.</p>
          </div>

          <div className="view-toggle" role="group" aria-label="Cambiar vista">
            <button
              type="button"
              className={vista === 'grid' ? 'is-active' : ''}
              aria-pressed={vista === 'grid'}
              aria-label="Vista de cuadrícula"
              onClick={() => setVista('grid')}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="8" height="8" rx="1.5" />
                <rect x="13" y="3" width="8" height="8" rx="1.5" />
                <rect x="3" y="13" width="8" height="8" rx="1.5" />
                <rect x="13" y="13" width="8" height="8" rx="1.5" />
              </svg>
            </button>
            <button
              type="button"
              className={vista === 'list' ? 'is-active' : ''}
              aria-pressed={vista === 'list'}
              aria-label="Vista de lista"
              onClick={() => setVista('list')}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>

        <div className={`tours-grid ${vista === 'list' ? 'is-list' : ''}`}>
          {paginados.map((tour) => (
            <TourCard key={tour.id} tour={tour} />
          ))}
        </div>

        {toursActivos.length === 0 && (
          <p className="tours-page__empty">No hay tours disponibles por ahora.</p>
        )}

        {/* Promociones */}
        {combos.length > 0 && (
          <div className="combos">
            <h2 className="combos__title">
              <span aria-hidden="true">✨</span> Promociones
            </h2>

            <div className="combos__grid">
              {combos.map((tour) => (
                <Link to={`/tours/${tour.id}`} key={tour.id} className="combo-card">
                  <img src={tour.imagen} alt={tour.nombre} loading="lazy" />
                  <div className="combo-card__body">
                    <h3>{tour.nombre}</h3>
                    <p>{tour.descripcionCorta}</p>
                    <span className="combo-card__duration">Duración: {tour.duracion}</span>
                  </div>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" className="combo-card__arrow">
                    <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Paginación */}
        {totalPaginas > 1 && (
          <div className="pagination">
            <button
              type="button"
              className="pagination__arrow"
              disabled={paginaActual === 1}
              onClick={() => setPagina((p) => Math.max(1, p - 1))}
              aria-label="Página anterior"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                className={`pagination__page ${n === paginaActual ? 'is-active' : ''}`}
                onClick={() => setPagina(n)}
              >
                {n}
              </button>
            ))}

            <button
              type="button"
              className="pagination__arrow"
              disabled={paginaActual === totalPaginas}
              onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
              aria-label="Página siguiente"
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
