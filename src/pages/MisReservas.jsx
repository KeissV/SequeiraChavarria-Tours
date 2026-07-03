import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, doc, onSnapshot, orderBy, query, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useTours } from '../context/ToursContext.jsx'
import { useDisponibilidad } from '../context/DisponibilidadContext.jsx'
import { liberarOcupacion, registrarOcupacion } from '../utils/disponibilidad.js'
import './MisReservas.css'

const MESES_ABREV = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

const TABS = [
  { id: 'proximas', label: 'Próximas' },
  { id: 'completadas', label: 'Completadas' },
  { id: 'canceladas', label: 'Canceladas' },
]

// "2024-10-15" -> new Date(...) sin problemas de zona horaria
function parseFechaISO(fechaISO) {
  if (!fechaISO) return null
  const [y, m, d] = fechaISO.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

function formatFechaCorta(fechaISO) {
  const d = parseFechaISO(fechaISO)
  if (!d) return { dia: '--', mes: '---', anio: '----' }
  return { dia: String(d.getDate()).padStart(2, '0'), mes: MESES_ABREV[d.getMonth()], anio: d.getFullYear() }
}

function formatFechaLarga(fechaISO) {
  const d = parseFechaISO(fechaISO)
  if (!d) return ''
  return `${d.getDate()} de ${MESES_ABREV[d.getMonth()]}`
}

function restarDias(fechaISO, dias) {
  const d = parseFechaISO(fechaISO)
  if (!d) return ''
  const copia = new Date(d)
  copia.setDate(copia.getDate() - dias)
  return `${copia.getDate()} de ${MESES_ABREV[copia.getMonth()]}`
}

// Clasifica cada reserva en una de las tres pestañas de la pantalla.
function categoria(reserva) {
  if (reserva.estado === 'cancelada') return 'canceladas'
  const fecha = parseFechaISO(reserva.fecha)
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  if (fecha && fecha < hoy) return 'completadas'
  return 'proximas'
}

const ESTADO_INFO = {
  pagado: { label: 'CONFIRMADA', className: 'is-confirmada' },
  pendiente: { label: 'PENDIENTE DE PAGO', className: 'is-pendiente' },
  comprobante_pendiente: { label: 'COMPROBANTE EN REVISIÓN', className: 'is-pendiente' },
  cancelada: { label: 'CANCELADA', className: 'is-cancelada' },
}

export default function MisReservas() {
  const { user } = useAuth()
  const { fechaBloqueada } = useDisponibilidad()
  const [tab, setTab] = useState('proximas')
  const [reservas, setReservas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [procesando, setProcesando] = useState('')

  useEffect(() => {
    if (!user) return
    setCargando(true)
    setError('')

    const q = query(collection(db, 'reservas'), where('uid', '==', user.uid), orderBy('creado', 'desc'))

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setReservas(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setCargando(false)
      },
      (err) => {
        console.error('Error al cargar las reservas:', err)
        setError('No pudimos cargar tus reservas. Intenta de nuevo en unos minutos.')
        setCargando(false)
      }
    )

    return unsubscribe
  }, [user])

  const agrupadas = useMemo(() => {
    const grupos = { proximas: [], completadas: [], canceladas: [] }
    reservas.forEach((r) => grupos[categoria(r)].push(r))
    return grupos
  }, [reservas])

  const visibles = agrupadas[tab]

  const cambiarEstado = async (id, estado) => {
    setProcesando(id)
    try {
      const reserva = reservas.find((r) => r.id === id)
      await updateDoc(doc(db, 'reservas', id), { estado })
      // Cancelar libera el cupo de esa fecha/tour para otro grupo.
      if (estado === 'cancelada' && reserva && reserva.estado !== 'cancelada') {
        await liberarOcupacion({ fecha: reserva.fecha, tourId: reserva.tourId, personas: reserva.personas })
      }
    } catch (err) {
      console.error('Error al actualizar la reserva:', err)
    } finally {
      setProcesando('')
    }
  }

  const cambiarFecha = async (reserva) => {
    const nuevaFecha = window.prompt('Nueva fecha para tu tour (AAAA-MM-DD):', reserva.fecha || '')
    if (!nuevaFecha || nuevaFecha === reserva.fecha) return

    if (fechaBloqueada(nuevaFecha, reserva.tourId)) {
      window.alert('Esa fecha ya no tiene cupo para este tour. Elegí otra fecha.')
      return
    }

    setProcesando(reserva.id)
    try {
      await updateDoc(doc(db, 'reservas', reserva.id), { fecha: nuevaFecha })
      await liberarOcupacion({ fecha: reserva.fecha, tourId: reserva.tourId, personas: reserva.personas })
      await registrarOcupacion({ fecha: nuevaFecha, tourId: reserva.tourId, personas: reserva.personas })
    } catch (err) {
      console.error('Error al cambiar la fecha:', err)
    } finally {
      setProcesando('')
    }
  }

  return (
    <>
      <section className="mis-reservas-header">
        <div className="container">
          <h1>Mis Reservas</h1>
          <p>Gestiona tus próximas aventuras y revisa tu historial de viajes.</p>
        </div>
      </section>

      <section className="section mis-reservas">
        <div className="container">
          <div className="reservas-tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`reservas-tabs__btn ${tab === t.id ? 'is-active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
                <span className="reservas-tabs__count">{agrupadas[t.id].length}</span>
              </button>
            ))}
          </div>

          {cargando && <p className="mis-reservas__estado">Cargando tus reservas…</p>}
          {!cargando && error && <p className="mis-reservas__estado mis-reservas__estado--error">{error}</p>}

          {!cargando && !error && visibles.length === 0 && (
            <div className="mis-reservas__vacio">
              <p>No tienes reservas {tab === 'proximas' ? 'próximas' : tab} por aquí todavía.</p>
              <Link to="/tours" className="btn btn-primary btn-sm">
                Explorar tours
              </Link>
            </div>
          )}

          <div className="reservas-lista">
            {!cargando &&
              !error &&
              visibles.map((reserva) => (
                <ReservaCard
                  key={reserva.id}
                  reserva={reserva}
                  tab={tab}
                  procesando={procesando === reserva.id}
                  onCancelar={() => {
                    if (window.confirm('¿Seguro que deseas cancelar esta reserva?')) {
                      cambiarEstado(reserva.id, 'cancelada')
                    }
                  }}
                  onPagar={() => cambiarEstado(reserva.id, 'pagado')}
                  onCambiarFecha={() => cambiarFecha(reserva)}
                />
              ))}
          </div>

          <div className="reservas-politicas">
            <span className="reservas-politicas__icon">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 3 4.5 6v6c0 5 3.4 8.4 7.5 9 4.1-.6 7.5-4 7.5-9V6L12 3Z" />
                <path d="M12 8v4.5M12 15.2v.1" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <strong>Políticas</strong>
              <p>
                Para recibir un reembolso completo, las cancelaciones deben realizarse con un mínimo de 72 horas de
                anticipación. De lo contrario, es posible que no se procese el reembolso total de su reserva.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

function ReservaCard({ reserva, tab, procesando, onCancelar, onPagar, onCambiarFecha }) {
  const { getTourById } = useTours()
  const tour = getTourById(reserva.tourId)
  const nombre = reserva.tourNombre || tour?.nombre || 'Tour'
  const imagen = tour?.imagen
  const lugar = tour?.lugarSalida?.nombre || 'Golfito, Puntarenas'
  const fechaCorta = formatFechaCorta(reserva.fecha)

  const estadoInfo =
    tab === 'completadas'
      ? { label: 'COMPLETADA', className: 'is-completada' }
      : ESTADO_INFO[reserva.estado] || { label: reserva.estado?.toUpperCase() || 'RESERVA', className: 'is-pendiente' }

  const esConfirmada = reserva.estado === 'pagado'
  const esPendientePago = reserva.estado === 'pendiente' || reserva.estado === 'comprobante_pendiente'

  return (
    <article className="reserva-card">
      <div className="reserva-card__media">
        {imagen ? <img src={imagen} alt={nombre} /> : <div className="reserva-card__media-fallback" />}
        <span className={`reserva-card__badge ${estadoInfo.className}`}>{estadoInfo.label}</span>
      </div>

      <div className="reserva-card__body">
        <div className="reserva-card__top">
          <div className="reserva-card__info">
            <h3>{nombre}</h3>
            <p className="reserva-card__lugar">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12Z" />
                <circle cx="12" cy="9" r="2.2" />
              </svg>
              {lugar}
            </p>

            <div className="reserva-card__meta">
              <div>
                <span className="reserva-card__meta-label">Fecha</span>
                <strong>
                  {fechaCorta.dia} {fechaCorta.mes}
                  <br />
                  {fechaCorta.anio}
                </strong>
              </div>
              <div>
                <span className="reserva-card__meta-label">Personas</span>
                <strong>{reserva.personas ?? '—'}</strong>
              </div>
              <div>
                <span className="reserva-card__meta-label">Precio total</span>
                <strong className="reserva-card__precio">${Number(reserva.total || 0).toFixed(2)}</strong>
              </div>
            </div>
          </div>

          {tab === 'proximas' && (
            <div className="reserva-card__actions">
              {esConfirmada && (
                <button type="button" className="btn-chip btn-chip--primary" onClick={onCambiarFecha} disabled={procesando}>
                  <IconCalendar /> Cambiar Fecha
                </button>
              )}
              {esPendientePago && (
                <button type="button" className="btn-chip btn-chip--primary" onClick={onPagar} disabled={procesando}>
                  <IconCard /> Pagar Ahora
                </button>
              )}
              <button type="button" className="btn-chip btn-chip--danger" onClick={onCancelar} disabled={procesando}>
                <IconClose /> Cancelar Reserva
              </button>
            </div>
          )}
        </div>

        <div className="reserva-card__footer">
          {tab === 'proximas' && esConfirmada && (
            <p className="reserva-card__nota">
              <IconCheckCircle /> Cancelación gratuita antes del {restarDias(reserva.fecha, 5)}.
            </p>
          )}
          {tab === 'proximas' && reserva.estado === 'pendiente' && (
            <p className="reserva-card__nota reserva-card__nota--warning">
              <IconWarning /> Pago requerido en las próximas 24 horas.
            </p>
          )}
          {tab === 'proximas' && reserva.estado === 'comprobante_pendiente' && (
            <p className="reserva-card__nota reserva-card__nota--warning">
              <IconWarning /> Estamos validando tu comprobante de transferencia.
            </p>
          )}
          {tab === 'completadas' && (
            <p className="reserva-card__nota">Esperamos que hayas disfrutado esta aventura el {formatFechaLarga(reserva.fecha)}.</p>
          )}
          {tab === 'canceladas' && <p className="reserva-card__nota">Esta reserva fue cancelada.</p>}

          {tour ? (
            <Link to={`/tours/${tour.id}`} className="reserva-card__link">
              Ver detalles del tour
            </Link>
          ) : (
            <span />
          )}
        </div>
      </div>
    </article>
  )
}

function IconCalendar() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3.5" y="5" width="17" height="16" rx="2.2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" strokeLinecap="round" />
    </svg>
  )
}

function IconCard() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.2" />
      <path d="M2.5 10h19" strokeLinecap="round" />
    </svg>
  )
}

function IconClose() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
    </svg>
  )
}

function IconCheckCircle() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.5l2.3 2.3L16 10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconWarning() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 3.5 21.5 20h-19L12 3.5Z" strokeLinejoin="round" />
      <path d="M12 10v4.2M12 17.3v.1" strokeLinecap="round" />
    </svg>
  )
}
