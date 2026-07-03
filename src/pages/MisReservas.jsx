import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useTours } from '../context/ToursContext.jsx'
import { useDisponibilidad } from '../context/DisponibilidadContext.jsx'
import { liberarOcupacion, registrarOcupacion } from '../utils/disponibilidad.js'
import { HORAS_MAXIMAS_PAGO, calcularReembolso, useAutoCancelarVencidas } from '../utils/cancelacion.js'
import { fileToCompressedDataUrl } from '../utils/imageUpload.js'
import TransferPaymentForm from '../components/checkout/TransferPaymentForm.jsx'
import BookingCalendar from '../components/tours/BookingCalendar.jsx'
import ConfirmModal from '../components/common/ConfirmModal.jsx'
import { IconArrowRight, IconShield } from '../components/checkout/CheckoutIcons.jsx'
// TransferPaymentForm y las notas de pago usan las clases "checkout-*" de
// ahí — la importo también acá por si el cliente nunca pasó por
// /reservar/pago en esta sesión
import '../pages/checkout/Pago.css'
import './MisReservas.css'

const MESES_ABREV = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']

const TABS = [
  { id: 'proximas', label: 'Próximas' },
  { id: 'completadas', label: 'Completadas' },
  { id: 'canceladas', label: 'Canceladas' },
]

// "2024-10-15" -> new Date(...) sin que la zona horaria arruine el día
function parseFechaISO(fechaISO) {
  if (!fechaISO) return null
  const [y, m, d] = fechaISO.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d)
}

// separa la fecha en día/mes/año para mostrarla en la tarjeta de la reserva
// (el bloque grande con el número del día arriba y el mes abajo)
function formatFechaCorta(fechaISO) {
  const d = parseFechaISO(fechaISO)
  if (!d) return { dia: '--', mes: '---', anio: '----' }
  return { dia: String(d.getDate()).padStart(2, '0'), mes: MESES_ABREV[d.getMonth()], anio: d.getFullYear() }
}

// muestra la fecha en un texto corrido, tipo "15 de Julio"
function formatFechaLarga(fechaISO) {
  const d = parseFechaISO(fechaISO)
  if (!d) return ''
  return `${d.getDate()} de ${MESES_ABREV[d.getMonth()]}`
}

// calcula una fecha X días antes de la fecha del tour, para mostrar hasta
// cuándo se puede cancelar con cada porcentaje de reembolso
function restarDias(fechaISO, dias) {
  const d = parseFechaISO(fechaISO)
  if (!d) return ''
  const copia = new Date(d)
  copia.setDate(copia.getDate() - dias)
  return `${copia.getDate()} de ${MESES_ABREV[copia.getMonth()]}`
}

// cuánto le queda para pagar antes de que la reserva se cancele sola
function textoPlazoPago(reserva) {
  const creadoMs = reserva.creado?.toMillis?.()
  if (!creadoMs) return `Pago requerido en las próximas ${HORAS_MAXIMAS_PAGO} horas o se cancela automáticamente.`
  const horasRestantes = HORAS_MAXIMAS_PAGO - (Date.now() - creadoMs) / (1000 * 60 * 60)
  if (horasRestantes <= 0) return 'Esta reserva está por cancelarse automáticamente por falta de pago.'
  return `Pago requerido en las próximas ${Math.ceil(horasRestantes)} horas o se cancela automáticamente.`
}

// decide en cuál de las tres pestañas cae cada reserva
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

// pantalla "Mis Reservas" del cliente: lista sus reservas en 3 pestañas
// (próximas, completadas, canceladas) y desde acá puede pagar, cambiar
// fecha, cancelar o ver el detalle completo de cada una
export default function MisReservas() {
  const { user } = useAuth()
  const { fechaBloqueada } = useDisponibilidad()
  const [tab, setTab] = useState('proximas')
  const [reservas, setReservas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [procesando, setProcesando] = useState('')
  const [reservaAPagar, setReservaAPagar] = useState(null)
  const [reservaAEditarFecha, setReservaAEditarFecha] = useState(null)
  const [reservaACancelar, setReservaACancelar] = useState(null)
  const [reservaDetalle, setReservaDetalle] = useState(null)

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

  useAutoCancelarVencidas(reservas)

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
      const cambios = { estado }
      if (estado === 'cancelada' && reserva && reserva.estado !== 'cancelada') {
        cambios.canceladoEn = serverTimestamp()
        cambios.estadoAntesDeCancelar = reserva.estado
        // solo hay plata que devolver (o retener) si ya se había aprobado
        // el pago, o si había subido comprobante sin revisar todavía
        // (probablemente sí transfirió — el admin lo verifica antes de
        // decidir el reembolso)
        if (reserva.estado === 'pagado' || reserva.estado === 'comprobante_pendiente') {
          const { horas, porcentaje } = calcularReembolso(reserva.fecha, reserva.horario)
          cambios.anticipacionCancelacionHoras = horas == null ? null : Math.round(horas)
          cambios.reembolsoPorcentaje = porcentaje
          cambios.montoRetenido = Number(reserva.total || 0) * (1 - porcentaje / 100)
        }
      }
      await updateDoc(doc(db, 'reservas', id), cambios)
      // al cancelar se libera el cupo de esa fecha/tour para otro grupo
      if (estado === 'cancelada' && reserva && reserva.estado !== 'cancelada') {
        await liberarOcupacion({ fecha: reserva.fecha, tourId: reserva.tourId, personas: reserva.personas })
      }
    } catch (err) {
      console.error('Error al actualizar la reserva:', err)
    } finally {
      setProcesando('')
    }
  }

  // "Pagar Ahora" no marca la reserva como pagada directo — pide el mismo
  // comprobante/referencia que al reservar, y queda pendiente de revisión,
  // igual que cualquier otra transferencia
  const enviarComprobante = async (reservaId, { referencia, comprobante }) => {
    setProcesando(reservaId)
    try {
      let comprobanteUrl = null
      let comprobanteNombre = null
      if (comprobante) {
        comprobanteNombre = comprobante.name
        if (comprobante.type.startsWith('image/')) {
          comprobanteUrl = await fileToCompressedDataUrl(comprobante)
        }
      }
      await updateDoc(doc(db, 'reservas', reservaId), {
        referenciaTransferencia: referencia || null,
        comprobanteUrl,
        comprobanteNombre,
        estado: 'comprobante_pendiente',
      })
      setReservaAPagar(null)
    } catch (err) {
      console.error('Error al enviar el comprobante:', err)
      throw err
    } finally {
      setProcesando('')
    }
  }

  const cambiarFecha = async (reserva, nuevaFecha) => {
    if (!nuevaFecha || nuevaFecha === reserva.fecha) return

    setProcesando(reserva.id)
    try {
      // primero registro el cupo en la fecha nueva — si ese día ya no
      // queda espacio, esto revienta ACÁ y no toco nada más (ni la reserva
      // ni el cupo de la fecha vieja, que sigue intacto). de paso, si el
      // tour ya tenía otra hora fijada ese día nuevo, me quedo con esa hora
      // real en vez de la que traía la reserva original
      const horarioReal = await registrarOcupacion({
        fecha: nuevaFecha,
        tourId: reserva.tourId,
        personas: reserva.personas,
        horario: reserva.horario,
      })
      await updateDoc(doc(db, 'reservas', reserva.id), { fecha: nuevaFecha, horario: horarioReal || reserva.horario })
      await liberarOcupacion({ fecha: reserva.fecha, tourId: reserva.tourId, personas: reserva.personas })
      setReservaAEditarFecha(null)
    } catch (err) {
      console.error('Error al cambiar la fecha:', err)
    } finally {
      setProcesando('')
    }
  }

  const confirmarCancelar = async () => {
    if (!reservaACancelar) return
    await cambiarEstado(reservaACancelar.id, 'cancelada')
    setReservaACancelar(null)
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
                  onCancelar={() => setReservaACancelar(reserva)}
                  onPagar={() => setReservaAPagar(reserva)}
                  onCambiarFecha={() => setReservaAEditarFecha(reserva)}
                  onVerDetalle={() => setReservaDetalle(reserva)}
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
                Cancelaciones con 72 horas o más de anticipación: reembolso completo. Entre 48 y 72 horas antes:
                reembolso del 50%. Con menos de 48 horas de anticipación: no aplica reembolso.
              </p>
            </div>
          </div>
        </div>
      </section>

      {reservaAPagar && (
        <PagarAhoraModal
          reserva={reservaAPagar}
          enviando={procesando === reservaAPagar.id}
          onCerrar={() => setReservaAPagar(null)}
          onEnviar={(datos) => enviarComprobante(reservaAPagar.id, datos)}
        />
      )}

      {reservaAEditarFecha && (
        <CambiarFechaModal
          reserva={reservaAEditarFecha}
          fechaBloqueada={fechaBloqueada}
          procesando={procesando === reservaAEditarFecha.id}
          onCerrar={() => setReservaAEditarFecha(null)}
          onConfirmar={(nuevaFecha) => cambiarFecha(reservaAEditarFecha, nuevaFecha)}
        />
      )}

      {reservaDetalle && <DetalleReservaModal reserva={reservaDetalle} onCerrar={() => setReservaDetalle(null)} />}

      <ConfirmModal
        open={Boolean(reservaACancelar)}
        title="Cancelar reserva"
        message={`¿Seguro que deseas cancelar tu reserva de "${reservaACancelar?.tourNombre || 'este tour'}"? Esta acción no se puede deshacer.`}
        confirmLabel="Sí, cancelar"
        cancelLabel="No, mantener"
        onConfirm={confirmarCancelar}
        onCancel={() => setReservaACancelar(null)}
      />
    </>
  )
}

// ventana emergente del botón "Pagar Ahora": pide el comprobante de una
// reserva que había quedado pendiente, igual que al reservar por primera vez
function PagarAhoraModal({ reserva, enviando, onCerrar, onEnviar }) {
  const [transferencia, setTransferencia] = useState({ referencia: '', comprobante: null })
  const [error, setError] = useState('')
  const [intentoEnviar, setIntentoEnviar] = useState(false)

  const transferenciaCompleta = Boolean(transferencia.referencia.trim()) && Boolean(transferencia.comprobante)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!transferenciaCompleta) {
      setIntentoEnviar(true)
      return
    }
    setError('')
    try {
      await onEnviar(transferencia)
    } catch (err) {
      setError(err.message || 'No se pudo enviar el comprobante. Intenta de nuevo.')
    }
  }

  return (
    <div className="mis-reservas-modal__overlay" onClick={onCerrar}>
      <div className="mis-reservas-modal__card" onClick={(e) => e.stopPropagation()}>
        <div className="mis-reservas-modal__head">
          <h2>Pagar {reserva.tourNombre}</h2>
          <button type="button" className="mis-reservas-modal__cerrar" onClick={onCerrar} aria-label="Cerrar">
            <IconClose />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <TransferPaymentForm value={transferencia} onChange={setTransferencia} intentoEnviar={intentoEnviar} />

          {error && <p className="form-note form-note--error">{error}</p>}

          <p className="checkout-note checkout-note--privacidad">
            <IconShield />
            Protegemos tu privacidad y cumplimos con los estándares de seguridad de datos más rigurosos.
          </p>

          <button type="submit" className="btn btn-primary" disabled={enviando}>
            {enviando ? 'Enviando…' : 'Enviar Comprobante'}
            <IconArrowRight />
          </button>
        </form>
      </div>
    </div>
  )
}

// ventana emergente del botón "Cambiar Fecha": abre el mismo calendario que
// se usa al reservar, ya bloqueando los días sin cupo
function CambiarFechaModal({ reserva, fechaBloqueada, procesando, onCerrar, onConfirmar }) {
  const [fecha, setFecha] = useState(reserva.fecha || '')
  const sinCambios = !fecha || fecha === reserva.fecha

  return (
    <div className="mis-reservas-modal__overlay" onClick={onCerrar}>
      <div className="mis-reservas-modal__card" onClick={(e) => e.stopPropagation()}>
        <div className="mis-reservas-modal__head">
          <h2>Cambiar fecha</h2>
          <button type="button" className="mis-reservas-modal__cerrar" onClick={onCerrar} aria-label="Cerrar">
            <IconClose />
          </button>
        </div>

        <p className="mis-reservas-modal__subtitulo">{reserva.tourNombre}</p>

        <BookingCalendar fecha={fecha} onChange={setFecha} tourId={reserva.tourId} fechaBloqueada={fechaBloqueada} />

        <button
          type="button"
          className="btn btn-primary mis-reservas-modal__submit"
          disabled={sinCambios || procesando}
          onClick={() => onConfirmar(fecha)}
        >
          {procesando ? 'Guardando…' : 'Confirmar Nueva Fecha'}
        </button>
      </div>
    </div>
  )
}

// ventana emergente de "Ver detalles de la reserva": muestra todo lo que se
// guardó de esa reserva puntual (no la info general del tour)
function DetalleReservaModal({ reserva, onCerrar }) {
  const { getTourById } = useTours()
  const tour = getTourById(reserva.tourId)
  const estadoInfo = ESTADO_INFO[reserva.estado] || { label: reserva.estado?.toUpperCase() || '—', className: 'is-pendiente' }

  return (
    <div className="mis-reservas-modal__overlay" onClick={onCerrar}>
      <div className="mis-reservas-modal__card" onClick={(e) => e.stopPropagation()}>
        <div className="mis-reservas-modal__head">
          <h2>{reserva.tourNombre || tour?.nombre || 'Detalle de la reserva'}</h2>
          <button type="button" className="mis-reservas-modal__cerrar" onClick={onCerrar} aria-label="Cerrar">
            <IconClose />
          </button>
        </div>

        <span className={`reserva-card__badge reserva-detalle__badge ${estadoInfo.className}`}>{estadoInfo.label}</span>

        <div className="reserva-detalle__grid">
          <DetalleCampo label="Fecha" valor={formatFechaLarga(reserva.fecha) || '—'} />
          <DetalleCampo label="Hora" valor={reserva.horario || '—'} />
          <DetalleCampo label="Personas" valor={reserva.personas ?? '—'} />
          <DetalleCampo label="Precio total" valor={`$${Number(reserva.total || 0).toFixed(2)}`} destacado />
          <DetalleCampo label="Método de pago" valor={reserva.metodoPago === 'transferencia' ? 'Transferencia / SINPE' : reserva.metodoPago || '—'} />
          {reserva.referenciaTransferencia && <DetalleCampo label="Referencia" valor={reserva.referenciaTransferencia} />}
        </div>

        <div className="reserva-detalle__grid">
          <DetalleCampo label="Nombre" valor={reserva.nombre || '—'} />
          <DetalleCampo label="Cédula / DIMEX" valor={reserva.cedula || '—'} />
          <DetalleCampo label="Correo" valor={reserva.correo || '—'} />
          <DetalleCampo label="Teléfono" valor={reserva.telefono || '—'} />
        </div>

        {reserva.notas && (
          <p className="reserva-detalle__notas">
            <strong>Notas:</strong> {reserva.notas}
          </p>
        )}

        {reserva.comprobanteUrl && (
          <div className="reserva-detalle__comprobante">
            <span className="field-label">Comprobante enviado</span>
            <img src={reserva.comprobanteUrl} alt="Comprobante de transferencia" />
          </div>
        )}
      </div>
    </div>
  )
}

// una fila de "etiqueta + valor" dentro del modal de detalle (evita repetir
// el mismo bloque de HTML por cada dato que se muestra)
function DetalleCampo({ label, valor, destacado }) {
  return (
    <div className="reserva-detalle__campo">
      <span className="reserva-detalle__campo-label">{label}</span>
      <strong className={destacado ? 'reserva-detalle__campo-valor--destacado' : ''}>{valor}</strong>
    </div>
  )
}

// una tarjeta de la lista de "Mis Reservas": foto, estado, datos básicos y
// los botones de acción, que cambian según en qué pestaña esté y en qué
// estado esté la reserva
function ReservaCard({ reserva, tab, procesando, onCancelar, onPagar, onCambiarFecha, onVerDetalle }) {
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
  // "Pagar Ahora" solo aplica si todavía no mandó comprobante — si ya lo
  // mandó (comprobante_pendiente), está esperando revisión
  const esPendientePago = reserva.estado === 'pendiente'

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
              <IconCheckCircle /> Reembolso completo antes del {restarDias(reserva.fecha, 3)}, 50% hasta el{' '}
              {restarDias(reserva.fecha, 2)}.
            </p>
          )}
          {tab === 'proximas' && reserva.estado === 'pendiente' && (
            <p className="reserva-card__nota reserva-card__nota--warning">
              <IconWarning /> {textoPlazoPago(reserva)}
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
          {tab === 'canceladas' && (
            <p className="reserva-card__nota">
              {reserva.motivoCancelacion === 'pago_no_realizado'
                ? 'Se canceló automáticamente por no recibir el pago dentro de las 24 horas.'
                : 'Esta reserva fue cancelada.'}
            </p>
          )}

          <button type="button" className="reserva-card__link" onClick={onVerDetalle}>
            Ver detalles de la reserva
          </button>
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
