import './TourSummaryCard.css'

/**
 * Tarjeta lateral con el resumen del tour seleccionado.
 * Se usa tanto en /reservar como en /reservar/pago para mantener
 * una experiencia consistente entre ambos pasos del flujo de reserva.
 */
export default function TourSummaryCard({ tour, personas, total, badge = 'Tour Seleccionado', children }) {
  if (!tour) return null

  return (
    <div className="summary-card">
      <img src={tour.imagen} alt={tour.nombre} />
      <span className="summary-card__badge">{badge}</span>
      <h3>{tour.nombre}</h3>
      <p className="summary-card__lugar">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z" />
          <circle cx="12" cy="9" r="2.2" />
        </svg>
        Lugar de salida: {tour.lugarSalida.nombre}
      </p>

      <div className="summary-card__row">
        <span>Pasajeros (x{personas})</span>
        <strong>${total.toFixed(2)}</strong>
      </div>
      <div className="summary-card__total">
        <span>Total</span>
        <strong>${total.toFixed(2)}</strong>
      </div>

      {children}
    </div>
  )
}
