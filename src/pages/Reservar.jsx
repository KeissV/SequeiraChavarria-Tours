import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTours } from '../context/ToursContext.jsx'
import { useHorarios } from '../context/HorariosContext.jsx'
import { useDisponibilidad } from '../context/DisponibilidadContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { guardarBorrador, leerBorrador } from '../utils/reservaDraft.js'
import QuantityStepper from '../components/tours/QuantityStepper.jsx'
import TourSummaryCard from '../components/tours/TourSummaryCard.jsx'
import BookingCalendar from '../components/tours/BookingCalendar.jsx'
import './Reservar.css'

// segundo paso de la reserva: confirma tour/fecha/horario/personas y pide
// los datos del cliente, antes de mandarlo a elegir cómo va a pagar
export default function Reservar() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { tours, getTourById } = useTours()
  const { horas } = useHorarios()
  const { fechaBloqueada, cupoRestante, horarioFijado } = useDisponibilidad()
  const { perfil } = useAuth()
  const tourIdParam = params.get('tour')
  const personasIniciales = Number(params.get('personas')) || 2
  const fechaInicial = params.get('fecha') || ''

  // si ya había avanzado con este mismo tour (por ejemplo volvió con "atrás"
  // desde /reservar/pago), retomo lo que ya había llenado en vez de arrancar de cero
  const borrador = leerBorrador()
  const tourIdEfectivo = tourIdParam || borrador?.tourId || ''
  const coincideBorrador = Boolean(borrador && borrador.tourId === tourIdEfectivo)

  const [tourId, setTourId] = useState(tourIdEfectivo)
  const [fecha, setFecha] = useState(coincideBorrador ? borrador.fecha || fechaInicial : fechaInicial)
  const [horario, setHorario] = useState(coincideBorrador ? borrador.horario || '' : '')
  const [personas, setPersonas] = useState(coincideBorrador ? borrador.personas || personasIniciales : personasIniciales)
  const [cliente, setCliente] = useState(
    coincideBorrador && borrador.cliente
      ? borrador.cliente
      : { nombre: '', correo: '', telefono: '', cedula: '', notas: '' }
  )
  // los campos arrancan en blanco sin marcar error. solo se ponen en rojo
  // los que falten después de que intente seguir sin completarlos
  const [intentoEnviar, setIntentoEnviar] = useState(false)

  // los tours llegan async desde Firestore, así que el tour inicial (el del
  // query param, o si no el primero de la lista) se fija apenas estén
  // disponibles, no solo en el primer render
  useEffect(() => {
    if (tourId || tours.length === 0) return
    setTourId(tourIdParam && getTourById(tourIdParam) ? tourIdParam : tours[0].id)
  }, [tours, tourId, tourIdParam, getTourById])

  const tour = getTourById(tourId)

  // si ya tiene sesión, le completo sus datos para que no los tenga que
  // volver a escribir. solo una vez, cuando termina de cargar el perfil
  useEffect(() => {
    if (!perfil) return
    setCliente((prev) => ({
      ...prev,
      nombre: prev.nombre || perfil.nombre || '',
      correo: prev.correo || perfil.correo || '',
      telefono: prev.telefono || perfil.telefono || '',
      cedula: prev.cedula || perfil.cedula || '',
    }))
  }, [perfil])

  // si la fecha que traía (por link, o porque otro grupo la ocupó mientras
  // tanto) ya no tiene cupo para este tour, la limpio
  useEffect(() => {
    if (fecha && tourId && fechaBloqueada(fecha, tourId)) {
      setFecha('')
    }
  }, [fecha, tourId, fechaBloqueada])

  const personasMax = fecha && tourId ? cupoRestante(fecha, tourId) || 15 : 15

  useEffect(() => {
    setPersonas((p) => Math.min(p, personasMax))
  }, [personasMax])

  // si ese tour ya tiene gente reservada ese día, la lancha ya salió (o va a
  // salir) a una hora fija — no se puede devolver por más gente a otra hora,
  // así que cualquier grupo nuevo queda pegado a esa misma hora
  const horaFija = fecha && tourId ? horarioFijado(fecha, tourId) : null

  useEffect(() => {
    if (horaFija) setHorario(horaFija)
  }, [horaFija])

  const extras = tour ? Math.max(0, personas - tour.personasBase) : 0
  const total = tour ? tour.precioBase + extras * tour.precioPersonaAdicional : 0

  // guarda el progreso a medida que lo va llenando, para que sobreviva un "atrás"
  useEffect(() => {
    if (!tourId) return
    guardarBorrador({ tourId, fecha, horario, personas, cliente, total })
  }, [tourId, fecha, horario, personas, cliente, total])

  const handleClienteChange = (e) => {
    const { name, value } = e.target
    setCliente((prev) => ({ ...prev, [name]: value }))
  }

  const camposFaltantes = [
    !fecha && 'fecha',
    !horario && 'horario',
    !cliente.nombre && 'nombre',
    !cliente.correo && 'correo',
    !cliente.telefono && 'teléfono',
    !cliente.cedula && 'cédula o DIMEX',
  ].filter(Boolean)

  const listoParaPagar = Boolean(tour) && camposFaltantes.length === 0

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!listoParaPagar) {
      // recién acá se marcan en rojo los campos que faltan
      setIntentoEnviar(true)
      return
    }
    // la reserva todavía no se guarda en Firestore: primero elige el método
    // de pago en /reservar/pago, que es quien realmente la crea
    navigate('/reservar/pago', {
      state: { tourId, fecha, horario, personas, cliente, total },
    })
  }

  return (
    <>
      <div className="container reservar__back">
        <Link to={tour ? `/tours/${tour.id}` : '/tours'}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Volver a detalles del tour
        </Link>
      </div>

      <section className="section reservar">
        <div className="container">
          <form className="reservar__grid" id="reserva-form" onSubmit={handleSubmit}>
            <div className="reservar__main">
              {/* Tour */}
              <div className="card">
                <h2 className="card__title">
                  <span className="card__title-icon">🎟️</span> Selección de Tour
                </h2>
                <div className="field">
                  Tour seleccionado
                  <div className="tour-select tour-select--fijo">{tour ? `${tour.nombre} en Golfito` : 'Cargando…'}</div>
                </div>
              </div>

              {/* Fecha y horario */}
              <div className="card">
                <h2 className="card__title">
                  <span className="card__title-icon">📅</span> Fecha y Horario
                </h2>
                <div className="reservar__fecha-grid">
                  <BookingCalendar
                    fecha={fecha}
                    onChange={setFecha}
                    tourId={tourId}
                    fechaBloqueada={fechaBloqueada}
                    className={intentoEnviar && !fecha ? 'is-vacio' : ''}
                  />

                  <div className={`horarios ${intentoEnviar && !horario ? 'is-vacio' : ''}`}>
                    <span className="field-label">Horarios disponibles</span>
                    {horaFija ? (
                      <>
                        <div className="horarios__list">
                          <button type="button" className="horario-chip is-selected" disabled>
                            🕐 {horaFija}
                          </button>
                        </div>
                        <p className="horarios__nota">
                          Ese día ya sale gente en este tour a las {horaFija} — la lancha no puede devolverse por más
                          gente a otra hora, así que tu grupo se suma a esa misma salida.
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="horarios__list">
                          {horas.map((h) => (
                            <button
                              key={h}
                              type="button"
                              className={`horario-chip ${horario === h ? 'is-selected' : ''}`}
                              onClick={() => setHorario(h)}
                            >
                              🕐 {h}
                            </button>
                          ))}
                        </div>
                        <p className="horarios__nota">Duración aproximada: {tour?.duracion}</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Pasajeros */}
              <div className="card">
                <h2 className="card__title">
                  <span className="card__title-icon">👥</span> Pasajeros
                </h2>
                <div className="pasajeros-row">
                  <div>
                    <strong>Total de Pasajeros</strong>
                    <p>Todas las edades</p>
                  </div>
                  <QuantityStepper value={personas} onChange={setPersonas} min={1} max={personasMax} />
                </div>
                {fecha && personasMax < 15 && (
                  <p className="form-note">Cupo restante para este tour ese día: {personasMax}.</p>
                )}
              </div>

              {/* Datos del cliente */}
              <div className="card">
                <h2 className="card__title">
                  <span className="card__title-icon">👤</span> Datos del Cliente
                </h2>
                <div className="reservar__row">
                  <label className={`field ${intentoEnviar && !cliente.nombre ? 'is-vacio' : ''}`}>
                    Nombre Completo
                    <input
                      type="text"
                      name="nombre"
                      placeholder="Ej. Juan Pérez"
                      required
                      value={cliente.nombre}
                      onChange={handleClienteChange}
                    />
                  </label>
                  <label className={`field ${intentoEnviar && !cliente.correo ? 'is-vacio' : ''}`}>
                    Correo Electrónico
                    <input
                      type="email"
                      name="correo"
                      placeholder="juan@ejemplo.com"
                      required
                      value={cliente.correo}
                      onChange={handleClienteChange}
                    />
                  </label>
                </div>
                <div className="reservar__row">
                  <label className={`field ${intentoEnviar && !cliente.telefono ? 'is-vacio' : ''}`}>
                    Teléfono
                    <input
                      type="tel"
                      name="telefono"
                      placeholder="+506 8888-8888"
                      required
                      value={cliente.telefono}
                      onChange={handleClienteChange}
                    />
                  </label>
                  <label className={`field ${intentoEnviar && !cliente.cedula ? 'is-vacio' : ''}`}>
                    Cédula o DIMEX
                    <input
                      type="text"
                      name="cedula"
                      placeholder="0-0000-0000"
                      required
                      value={cliente.cedula}
                      onChange={handleClienteChange}
                    />
                  </label>
                </div>
                <label className="field">
                  Requerimientos Especiales (Opcional)
                  <textarea
                    name="notas"
                    rows={3}
                    placeholder="Alergias, necesidades dietéticas, etc."
                    value={cliente.notas}
                    onChange={handleClienteChange}
                  />
                </label>

              </div>
            </div>

            <aside className="reservar__sidebar">
              <TourSummaryCard tour={tour} personas={personas} total={total}>
                <button type="submit" form="reserva-form" className="btn btn-primary summary-card__cta">
                  Proceder al Pago
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </TourSummaryCard>
            </aside>
          </form>
        </div>
      </section>
    </>
  )
}
