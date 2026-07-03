import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAdminReservas } from '../../context/AdminReservasContext.jsx'
import { useTours } from '../../context/ToursContext.jsx'
import { useHorarios } from '../../context/HorariosContext.jsx'
import { useDisponibilidad } from '../../context/DisponibilidadContext.jsx'
import { registrarOcupacion } from '../../utils/disponibilidad.js'
import { calcularMontoTour } from '../../data/adminTours.js'
import BookingCalendar from '../../components/tours/BookingCalendar.jsx'
import { IconArrowLeft, IconUser, IconBoat, IconDollar } from '../../components/admin/AdminIcons.jsx'
import '../../styles/booking-shared.css'
import './AdminNuevaReserva.css'

const METODOS_PAGO = ['Transferencia', 'SINPE Móvil', 'Efectivo']

// formulario para que el admin registre a mano una reserva (cliente que
// llama o llega directo), usando el mismo calendario y las mismas reglas de
// cupo que el flujo normal del cliente
export default function AdminNuevaReserva() {
  const navigate = useNavigate()
  const { agregarReserva } = useAdminReservas()
  const { tours } = useTours()
  const { horas } = useHorarios()
  const { cupoRestante, fechaBloqueada, horarioFijado } = useDisponibilidad()
  const [errorCupo, setErrorCupo] = useState('')

  const [form, setForm] = useState({
    nombre: '',
    cedula: '',
    correo: '',
    telefono: '',
    tourId: tours[0]?.id || '',
    fecha: '',
    hora: horas[0] || '',
    personas: 1,
    metodoPago: METODOS_PAGO[0],
  })
  const [guardando, setGuardando] = useState(false)

  const tourSeleccionado = tours.find((t) => t.id === form.tourId)
  const monto = useMemo(() => calcularMontoTour(tourSeleccionado, form.personas), [tourSeleccionado, form.personas])

  const actualizar = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }))

  const cambiarTour = (tourId) => setForm((prev) => ({ ...prev, tourId }))

  // capacidad máxima de una lancha (ver src/scripts/seedFirestore.js), o el
  // cupo real que le queda a ese tour esa fecha si ya hay algo reservado
  const personasMax = form.fecha ? cupoRestante(form.fecha, form.tourId) || 15 : 15

  // si ese tour ya tiene gente reservada esa fecha, la hora de salida ya
  // quedó fija (la lancha no se devuelve por más gente a otra hora) — se
  // bloquea el select y se deja la hora que ya está en uso
  const horaFija = form.fecha ? horarioFijado(form.fecha, form.tourId) : null

  useEffect(() => {
    if (horaFija) setForm((prev) => (prev.hora === horaFija ? prev : { ...prev, hora: horaFija }))
  }, [horaFija])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorCupo('')
    if (!form.nombre.trim() || !tourSeleccionado || !form.fecha) return

    if (fechaBloqueada(form.fecha, form.tourId)) {
      setErrorCupo('Ese día ya no tiene cupo para este tour (o ya hay 2 tours distintos reservados, y no quedan lanchas libres).')
      return
    }

    setGuardando(true)
    try {
      // registro el cupo antes de crear la reserva, para usar la hora real
      // (por si otro grupo la fijó justo antes de que este formulario se enviara)
      const horarioReal = await registrarOcupacion({
        fecha: form.fecha,
        tourId: tourSeleccionado.id,
        personas: form.personas,
        horario: form.hora,
      })
      await agregarReserva({
        tourId: tourSeleccionado.id,
        tourNombre: tourSeleccionado.nombre,
        fecha: form.fecha,
        horario: horarioReal || form.hora,
        personas: form.personas,
        nombre: form.nombre.trim(),
        cedula: form.cedula.trim(),
        correo: form.correo.trim(),
        telefono: form.telefono.trim(),
        total: monto,
        metodoPago: form.metodoPago,
        estado: 'pendiente',
      })
      navigate('/admin/reservas')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="admin-nueva-reserva">
      <Link to="/admin/reservas" className="admin-back-link">
        <IconArrowLeft /> Volver
      </Link>

      <div className="admin-page-head">
        <div>
          <h1>Nueva Reserva Manual</h1>
          <p>Complete los datos para registrar una nueva reservación en el sistema.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="admin-nueva-reserva__form">
        <section className="admin-card">
          <div className="admin-card__section-title">
            <IconUser /> Datos del Cliente
          </div>
          <div className="admin-card__body">
            <div className="admin-field-row">
              <div className="admin-field">
                <label htmlFor="nombre">Nombre Completo</label>
                <input
                  id="nombre"
                  type="text"
                  placeholder="Ej. Juan Pérez"
                  value={form.nombre}
                  onChange={(e) => actualizar('nombre', e.target.value)}
                  required
                />
              </div>
              <div className="admin-field">
                <label htmlFor="cedula">Cédula / DIMEX</label>
                <input
                  id="cedula"
                  type="text"
                  placeholder="0-0000-0000"
                  value={form.cedula}
                  onChange={(e) => actualizar('cedula', e.target.value)}
                />
              </div>
            </div>
            <div className="admin-field-row">
              <div className="admin-field">
                <label htmlFor="correo">Correo Electrónico</label>
                <input
                  id="correo"
                  type="email"
                  placeholder="cliente@ejemplo.com"
                  value={form.correo}
                  onChange={(e) => actualizar('correo', e.target.value)}
                />
              </div>
              <div className="admin-field">
                <label htmlFor="telefono">Teléfono</label>
                <input
                  id="telefono"
                  type="tel"
                  placeholder="+506 0000-0000"
                  value={form.telefono}
                  onChange={(e) => actualizar('telefono', e.target.value)}
                />
              </div>
            </div>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card__section-title">
            <IconBoat /> Detalles del Tour
          </div>
          <div className="admin-card__body">
            <div className="admin-field">
              <label htmlFor="tour">Seleccionar Tour</label>
              <select id="tour" value={form.tourId} onChange={(e) => cambiarTour(e.target.value)}>
                {tours.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-field">
              <label>Fecha</label>
              <BookingCalendar
                fecha={form.fecha}
                onChange={(f) => actualizar('fecha', f)}
                tourId={form.tourId}
                fechaBloqueada={fechaBloqueada}
                className="admin-nueva-reserva__calendario"
              />
              {form.fecha && (
                <span className="admin-monto-nota">
                  Cupo restante ese día para este tour: {cupoRestante(form.fecha, form.tourId)}
                </span>
              )}
            </div>

            <div className="admin-field-row">
              <div className="admin-field">
                <label htmlFor="hora">Hora</label>
                <select
                  id="hora"
                  value={form.hora}
                  onChange={(e) => actualizar('hora', e.target.value)}
                  disabled={Boolean(horaFija)}
                >
                  {horas.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
                {horaFija && (
                  <span className="admin-monto-nota">
                    Ese día ya sale este tour a las {horaFija} — la lancha no se puede devolver por más gente a otra hora.
                  </span>
                )}
              </div>
              <div className="admin-field">
                <label>Cantidad de Personas</label>
                <div className="admin-qty">
                  <button
                    type="button"
                    onClick={() => actualizar('personas', Math.max(1, form.personas - 1))}
                    disabled={form.personas <= 1}
                    aria-label="Restar persona"
                  >
                    −
                  </button>
                  <span>{form.personas}</span>
                  <button
                    type="button"
                    onClick={() => actualizar('personas', Math.min(personasMax, form.personas + 1))}
                    disabled={form.personas >= personasMax}
                    aria-label="Sumar persona"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card__section-title">
            <IconDollar /> Detalles de Pago
          </div>
          <div className="admin-card__body">
            <div className="admin-field-row">
              <div className="admin-field">
                <label htmlFor="metodo">Método de Pago</label>
                <select id="metodo" value={form.metodoPago} onChange={(e) => actualizar('metodoPago', e.target.value)}>
                  {METODOS_PAGO.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div className="admin-field">
                <label>Monto Total (Calculado)</label>
                <div className="admin-monto-box">${monto.toFixed(2)}</div>
                {tourSeleccionado && (
                  <span className="admin-monto-nota">
                    Tarifa base: ${tourSeleccionado.precioBase} (1–{tourSeleccionado.personasBase} pers). +$
                    {tourSeleccionado.precioPersonaAdicional} por pers. adicional.
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {errorCupo && <p className="form-note form-note--error">{errorCupo}</p>}

        <div className="admin-nueva-reserva__actions">
          <button type="button" className="btn-admin btn-admin--outline" onClick={() => navigate('/admin/reservas')}>
            Cancelar
          </button>
          <button type="submit" className="btn-admin btn-admin--primary" disabled={guardando}>
            Guardar Reserva
          </button>
        </div>
      </form>
    </div>
  )
}
