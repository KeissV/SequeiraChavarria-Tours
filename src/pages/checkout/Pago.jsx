import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db, auth } from '../../firebase.js'
import { useTours } from '../../context/ToursContext.jsx'
import { registrarOcupacion } from '../../utils/disponibilidad.js'
import { leerBorrador, limpiarBorrador } from '../../utils/reservaDraft.js'
import { fileToCompressedDataUrl } from '../../utils/imageUpload.js'
import TourSummaryCard from '../../components/tours/TourSummaryCard.jsx'
import TransferPaymentForm from '../../components/checkout/TransferPaymentForm.jsx'
import ConfirmModal from '../../components/common/ConfirmModal.jsx'
import { IconArrowRight, IconClock, IconShield } from '../../components/checkout/CheckoutIcons.jsx'
import './Pago.css'

const TRANSFER_VACIA = { referencia: '', comprobante: null }

// último paso: acá se crea la reserva de verdad en Firestore, ya sea con
// comprobante subido o dejándola pendiente para pagar después
export default function Pago() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const { tours, getTourById } = useTours()

  // la reserva llega como state desde /reservar. si la persona entra directo
  // (o recarga la página, o volvió con "atrás"), la recupero del borrador
  // guardado en sessionStorage; si tampoco hay eso, armo uno razonable con
  // los query params
  const borrador = leerBorrador()
  const draft = location.state ?? borrador ?? {
    tourId: params.get('tour') && getTourById(params.get('tour')) ? params.get('tour') : tours[0]?.id ?? '',
    fecha: '',
    horario: '',
    personas: Number(params.get('personas')) || 2,
    cliente: { nombre: '', correo: '', telefono: '', cedula: '', notas: '' },
    total: 0,
  }

  const tour = getTourById(draft.tourId)
  const total = draft.total || tour?.precioBase || 0

  const [transferencia, setTransferencia] = useState(TRANSFER_VACIA)
  const [status, setStatus] = useState('idle')
  const [errorComprobante, setErrorComprobante] = useState('')
  const [intentoEnviar, setIntentoEnviar] = useState(false)
  const [estadoFinal, setEstadoFinal] = useState('')

  const transferenciaCompleta = Boolean(transferencia.referencia.trim()) && Boolean(transferencia.comprobante)

  const guardarReserva = async (estado) => {
    setStatus('sending')
    setErrorComprobante('')
    try {
      // el comprobante (si es imagen) se guarda comprimido directo en el
      // documento — no tengo Firebase Storage en este proyecto, así que
      // reutilizo la misma técnica que las fotos de los tours. un PDF no se
      // puede comprimir así, ahí solo guardo el nombre del archivo.
      //
      // OJO: esto solo aplica cuando de verdad está mandando el comprobante
      // ("Ya Transferí"). Si le dio "Pagar más tarde", la reserva queda en
      // pendiente y no debe guardar nada de lo que haya alcanzado a llenar
      // en el formulario — si no, quedaría una reserva "pendiente" con un
      // comprobante adjunto, como si ya lo hubiera mandado a revisión sin serlo
      let comprobanteUrl = null
      let comprobanteNombre = null
      let referenciaTransferencia = null
      if (estado === 'comprobante_pendiente' && transferencia.comprobante) {
        comprobanteNombre = transferencia.comprobante.name
        if (transferencia.comprobante.type.startsWith('image/')) {
          try {
            comprobanteUrl = await fileToCompressedDataUrl(transferencia.comprobante)
          } catch (err) {
            console.error('Error al procesar el comprobante:', err)
            setErrorComprobante(err.message || 'No se pudo procesar el comprobante.')
            setStatus('idle')
            return
          }
        }
        referenciaTransferencia = transferencia.referencia || null
      }

      // registro el cupo ANTES de crear la reserva: así, si otro grupo ya
      // fijó la hora de salida de este tour ese día, uso esa hora real (no
      // la que haya elegido esta persona) para que la reserva quede
      // guardada con el dato correcto desde el principio
      const horarioReal = await registrarOcupacion({
        fecha: draft.fecha,
        tourId: draft.tourId,
        personas: draft.personas,
        horario: draft.horario,
      })

      await addDoc(collection(db, 'reservas'), {
        uid: auth.currentUser?.uid ?? null,
        tourId: draft.tourId,
        tourNombre: tour?.nombre ?? '',
        fecha: draft.fecha,
        horario: horarioReal || draft.horario,
        personas: draft.personas,
        ...draft.cliente,
        total,
        metodoPago: 'transferencia',
        referenciaTransferencia,
        comprobanteUrl,
        comprobanteNombre,
        estado,
        creado: serverTimestamp(),
      })

      // guardo los datos del cliente (menos "notas", que es solo de esta
      // reserva) en su perfil para la próxima vez — por ejemplo el teléfono,
      // que no se pide al registrarse
      if (auth.currentUser) {
        const { notas: _notas, ...datosPerfil } = draft.cliente
        await setDoc(doc(db, 'usuarios', auth.currentUser.uid), datosPerfil, { merge: true })
      }

      limpiarBorrador()
      setEstadoFinal(estado)
      setStatus('sent')
    } catch (err) {
      console.error('Error al procesar el pago:', err)
      setStatus('error')
    }
  }

  const handlePagar = (e) => {
    e.preventDefault()
    if (!transferenciaCompleta) {
      setIntentoEnviar(true)
      return
    }
    guardarReserva('comprobante_pendiente')
  }

  const handlePagarMasTarde = () => {
    guardarReserva('pendiente')
  }

  if (status === 'sent') {
    return (
      <ConfirmModal
        open
        title="¡Reserva recibida!"
        message={
          estadoFinal === 'pendiente'
            ? 'Tu reserva quedó guardada. Recordá completar el pago pronto para asegurar tu cupo — podés hacerlo cuando quieras desde "Mis Reservas".'
            : 'Recibimos tu comprobante. Nuestro equipo lo va a revisar (2 a 4 horas hábiles) y te avisamos por la campana de notificaciones si fue aprobado o rechazado.'
        }
        confirmLabel="Ir a Mis Reservas"
        onConfirm={() => navigate('/mis-reservas')}
      />
    )
  }

  return (
    <>
      <div className="container reservar__back">
        <Link to="/reservar">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Volver a la reserva
        </Link>
      </div>

      <section className="section reservar pago">
        <div className="container">
          <h1 className="pago__title">Finalizar Reserva</h1>

          <div className="reservar__grid">
            <div className="reservar__main">
              <TransferPaymentForm value={transferencia} onChange={setTransferencia} intentoEnviar={intentoEnviar} />

              {errorComprobante && <p className="form-note form-note--error">{errorComprobante}</p>}

              <p className="checkout-note checkout-note--privacidad">
                <IconShield />
                Protegemos tu privacidad y cumplimos con los estándares de seguridad de datos más
                rigurosos.
              </p>

              {status === 'error' && (
                <p className="form-note form-note--error">
                  No se pudo procesar el pago. Intentá de nuevo en unos minutos.
                </p>
              )}
            </div>

            <aside className="reservar__sidebar">
              <TourSummaryCard tour={tour} personas={draft.personas} total={total}>
                <button
                  type="button"
                  className="btn btn-primary summary-card__cta"
                  disabled={status === 'sending'}
                  onClick={handlePagar}
                >
                  {status === 'sending' ? 'Procesando…' : 'Ya Transferí'}
                  <IconArrowRight />
                </button>

                <button
                  type="button"
                  className="btn btn-outline summary-card__cta-secondary"
                  disabled={status === 'sending'}
                  onClick={handlePagarMasTarde}
                >
                  <IconClock />
                  Pagar más tarde
                </button>
              </TourSummaryCard>
            </aside>
          </div>
        </div>
      </section>
    </>
  )
}
