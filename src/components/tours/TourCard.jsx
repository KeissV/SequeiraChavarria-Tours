import { Link } from 'react-router-dom'
import './TourCard.css'

const badgeClass = {
  Aventura: 'badge--aventura',
  Naturaleza: 'badge--naturaleza',
  Temporal: 'badge--temporal',
  Popular: 'badge--popular',
}

// tarjeta de un tour para el catálogo (Home y Tours): foto, nombre,
// duración, categoría y un botón que lleva al detalle
export default function TourCard({ tour }) {
  return (
    <article className="tour-card">
      <div className="tour-card__image">
        <img src={tour.imagen} alt={tour.nombre} loading="lazy" />
      </div>
      <div className="tour-card__body">
        <h3>{tour.nombre}</h3>
        <p>{tour.descripcionCorta ?? tour.descripcion}</p>
        <div className="tour-card__meta">
          <span className="tour-card__duration">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 3" strokeLinecap="round" />
            </svg>
            {tour.duracion}
          </span>
          <span className={`badge ${badgeClass[tour.categoria] ?? ''}`}>{tour.categoria}</span>
        </div>

        <div className="tour-card__footer">
          <span className="tour-card__price">Precio según grupo</span>
          <Link to={`/tours/${tour.id}`} className="btn btn-primary btn-sm">
            Ver detalle
          </Link>
        </div>
      </div>
    </article>
  )
}
