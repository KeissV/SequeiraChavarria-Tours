import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTours } from '../context/ToursContext.jsx'
import { useDisponibilidad } from '../context/DisponibilidadContext.jsx'
import QuantityStepper from '../components/tours/QuantityStepper.jsx'
import ConfirmModal from '../components/common/ConfirmModal.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { guardarBorrador, leerBorrador } from '../utils/reservaDraft.js'
import './TourDetalle.css'

function hoyISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const badgeClass = {
  Aventura: 'badge--aventura',
  Naturaleza: 'badge--naturaleza',
  Temporal: 'badge--temporal',
  Popular: 'badge--popular',
}

// Fijas por diseño: aplican igual a cualquier tour, no vienen de Firestore.
const RECOMENDACIONES_GENERALES = [
  { icono: 'sun', titulo: 'Bloqueador solar', texto: 'El sol del golfo pega fuerte incluso con nubes.' },
  { icono: 'hat', titulo: 'Ropa ligera y gorra', texto: 'Vestite fresco y protegido para estar varias horas al aire libre.' },
  { icono: 'pill', titulo: 'Pastillas para el mareo', texto: 'Si sos sensible, tomalas 30 min antes de zarpar.' },
  { icono: 'camera', titulo: 'Cámara o celular', texto: 'Para capturar la fauna y los paisajes durante el recorrido.' },
]

const iconos = {
  sun: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" strokeLinecap="round" />
    </svg>
  ),
  hat: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 14c0-4 4-7 9-7s9 3 9 7" strokeLinecap="round" />
      <path d="M2 14h20" strokeLinecap="round" />
      <path d="M9 7c0-2 1.3-4 3-4s3 2 3 4" strokeLinecap="round" />
    </svg>
  ),
  pill: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3.5" y="8" width="17" height="8" rx="4" transform="rotate(-35 12 12)" />
      <path d="M12 12l3.2-3.2" strokeLinecap="round" transform="rotate(-35 12 12)" />
    </svg>
  ),
  camera: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.2" />
    </svg>
  ),
}

export default function TourDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { getTourById, loading } = useTours()
  const { fechaBloqueada, cupoRestante } = useDisponibilidad()
  const tour = getTourById(id)

  // Si ya había empezado a reservar este mismo tour (y volvió con "atrás"
  // desde /reservar), recuperamos la fecha/personas que había elegido.
  const [fecha, setFecha] = useState(() => {
    const borrador = leerBorrador()
    return borrador?.tourId === id ? borrador.fecha || '' : ''
  })
  const [personas, setPersonas] = useState(() => {
    const borrador = leerBorrador()
    return borrador?.tourId === id ? borrador.personas || 1 : 1
  })
  const [destinoPendiente, setDestinoPendiente] = useState(null)
  const [errorFecha, setErrorFecha] = useState('')

  // Solo hay 2 lanchas: si la fecha ya tiene 2 tours distintos reservados
  // (y este no es ninguno de esos 2) o ya no le queda cupo a este tour ese
  // día, no se puede reservar ahí. Mientras no haya fecha, se permite subir
  // hasta la capacidad de una lancha (15).
  const personasMax = fecha && tour ? cupoRestante(fecha, tour.id) || 15 : 15

  useEffect(() => {
    setPersonas((p) => Math.min(p, personasMax))
  }, [personasMax])

  useEffect(() => {
    guardarBorrador({ tourId: id, fecha, personas })
  }, [id, fecha, personas])

  if (loading) {
    return null
  }

  if (!tour) {
    return (
      <section className="section">
        <div className="container tour-detalle__not-found">
          <h1>No encontramos este tour</h1>
          <p>Puede que el enlace esté roto o el tour ya no esté disponible.</p>
          <Link to="/tours" className="btn btn-primary">
            Volver al catálogo
          </Link>
        </div>
      </section>
    )
  }

  const extras = Math.max(0, personas - tour.personasBase)
  const total = tour.precioBase + extras * tour.precioPersonaAdicional

  const handleFechaChange = (nuevaFecha) => {
    setErrorFecha('')
    if (nuevaFecha && fechaBloqueada(nuevaFecha, tour.id)) {
      setErrorFecha('Esa fecha ya no tiene cupo para este tour (o ya hay 2 tours distintos reservados ese día). Elegí otra fecha.')
      setFecha('')
      return
    }
    setFecha(nuevaFecha)
  }

  const handleReservar = () => {
    if (!fecha) {
      setErrorFecha('Elegí una fecha para reservar este tour.')
      return
    }
    const destino = `/reservar?tour=${tour.id}&fecha=${fecha}&personas=${personas}`
    // Solo los usuarios con sesión iniciada pueden reservar. Si no hay
    // sesión, avisamos por qué antes de mandarlo a iniciar sesión, y
    // recordamos a dónde volver una vez inicie.
    if (!user) {
      setDestinoPendiente(destino)
      return
    }
    navigate(destino)
  }

  return (
    <>
      <div className="container tour-detalle__back">
        <Link to="/tours">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Volver al catálogo
        </Link>
      </div>

      <div className="tour-detalle__hero">
        <img src={tour.imagenHero ?? tour.imagen} alt={tour.nombre} />
        <div className="tour-detalle__hero-scrim" />
        <div className="container tour-detalle__hero-content">
          <span className={`badge ${badgeClass[tour.categoria] ?? ''}`}>{tour.categoria}</span>
          <span className="tour-detalle__duration">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 3" strokeLinecap="round" />
            </svg>
            {tour.duracion}
          </span>
          <h1>{tour.nombre}</h1>
          <p>{tour.descripcionCorta}</p>
        </div>
      </div>

      <section className="section tour-detalle">
        <div className="container tour-detalle__grid">
          <div className="tour-detalle__main">
            <h2>Una experiencia auténtica entre raíces y canales</h2>
            {tour.descripcionLarga.map((parrafo, i) => (
              <p key={i}>{parrafo}</p>
            ))}

            <h3 className="tour-detalle__subtitle">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s7-6.2 7-12A7 7 0 0 0 5 10c0 5.8 7 12 7 12Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              Recomendaciones
            </h3>
            <div className="recomendaciones-grid">
              {RECOMENDACIONES_GENERALES.map((r) => (
                <div className="recomendacion" key={r.titulo}>
                  <span className="recomendacion__icon">{iconos[r.icono]}</span>
                  <div>
                    <strong>{r.titulo}</strong>
                    <p>{r.texto}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="lugar-salida">
              <span className="lugar-salida__icon">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z" />
                  <circle cx="12" cy="9" r="2.5" />
                </svg>
              </span>
              <div>
                <strong>Lugar de salida</strong>
                <p>
                  <b>{tour.lugarSalida.nombre}.</b> {tour.lugarSalida.descripcion}
                </p>
              </div>
            </div>

            {tour.galeria?.length > 0 && (
              <div className="galeria">
                <img src={tour.galeria[0]} alt={`${tour.nombre} 1`} className="galeria__principal" />
                <div className="galeria__secundarias">
                  {tour.galeria.slice(1, 3).map((src, i) => (
                    <img key={i} src={src} alt={`${tour.nombre} ${i + 2}`} />
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside className="tour-detalle__sidebar">
            <div className="booking-card">
              <h3>Reserva tu aventura</h3>
              <p className="booking-card__subtitle">Seleccioná tu fecha y la cantidad de personas.</p>

              <div className="booking-card__price-rows">
                <div className="booking-card__price-row">
                  <span>Base ({tour.personasBase <= 1 ? '1' : `1–${tour.personasBase}`} personas)</span>
                  <strong>${tour.precioBase}</strong>
                </div>
                <div className="booking-card__price-row">
                  <span>Persona adicional (desde la {tour.personasBase + 1}.ª)</span>
                  <strong>+${tour.precioPersonaAdicional} c/u</strong>
                </div>
              </div>

              <label className="booking-card__field">
                Fecha del tour
                <input
                  type="date"
                  required
                  min={hoyISO()}
                  value={fecha}
                  className={errorFecha && !fecha ? 'is-vacio' : ''}
                  onChange={(e) => handleFechaChange(e.target.value)}
                />
              </label>
              {errorFecha && <p className="form-note form-note--error">{errorFecha}</p>}

              <div className="booking-card__field">
                Número de personas
                <QuantityStepper value={personas} onChange={setPersonas} min={1} max={personasMax} />
              </div>

              <div className="booking-card__total">
                <span>Total estimado</span>
                <strong>${total.toFixed(2)}</strong>
              </div>

              <button type="button" className="btn btn-primary booking-card__cta" onClick={handleReservar}>
                Reservar este tour
              </button>
              {!user && (
                <p className="booking-card__login-note">
                  <Link to="/login" state={{ from: `/tours/${tour.id}` }}>Inicia sesión</Link> para completar tu reserva.
                </p>
              )}
            </div>
          </aside>
        </div>
      </section>

      <ConfirmModal
        open={destinoPendiente !== null}
        title="Iniciá sesión para reservar"
        message="Necesitás una cuenta para reservar este tour. Iniciá sesión o registrate para continuar."
        confirmLabel="Iniciar sesión"
        cancelLabel="Cancelar"
        onCancel={() => setDestinoPendiente(null)}
        onConfirm={() => navigate('/login', { state: { from: destinoPendiente } })}
      />
    </>
  )
}
