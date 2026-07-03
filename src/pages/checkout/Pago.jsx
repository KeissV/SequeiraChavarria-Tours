import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { addDoc, collection, doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db, auth } from '../../firebase.js'
import { useTours } from '../../context/ToursContext.jsx'
import { registrarOcupacion } from '../../utils/disponibilidad.js'
import { leerBorrador, limpiarBorrador } from '../../utils/reservaDraft.js'
import TourSummaryCard from '../../components/tours/TourSummaryCard.jsx'
import PaymentMethodTabs from '../../components/checkout/PaymentMethodTabs.jsx'
import CardPaymentForm from '../../components/checkout/CardPaymentForm.jsx'
import TransferPaymentForm from '../../components/checkout/TransferPaymentForm.jsx'
import { IconArrowRight, IconClock, IconShield } from '../../components/checkout/CheckoutIcons.jsx'
import './Pago.css'

const CARD_VACIA = { nombreTitular: '', numeroTarjeta: '', vencimiento: '', cvv: '' }
const TRANSFER_VACIA = { referencia: '', comprobante: null }

export default function Pago() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const { tours, getTourById } = useTours()

  // La reserva llega como state desde /reservar. Si la persona entra directo
  // (o recarga la página, o volvió con "atrás"), se recupera del borrador
  // guardado en sessionStorage; si tampoco hay eso, se arma uno razonable
  // con los query params.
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

  const [metodo, setMetodo] = useState('tarjeta')
  const [tarjeta, setTarjeta] = useState(CARD_VACIA)
  const [transferencia, setTransferencia] = useState(TRANSFER_VACIA)
  const [status, setStatus] = useState('idle')

  const tarjetaCompleta = Boolean(
    tarjeta.nombreTitular && tarjeta.numeroTarjeta && tarjeta.vencimiento && tarjeta.cvv
  )
  const transferenciaCompleta = Boolean(transferencia.referencia)

  const listoParaPagar = metodo === 'tarjeta' ? tarjetaCompleta : transferenciaCompleta

  const guardarReserva = async (estado) => {
    setStatus('sending')
    try {
      await addDoc(collection(db, 'reservas'), {
        uid: auth.currentUser?.uid ?? null,
        tourId: draft.tourId,
        tourNombre: tour?.nombre ?? '',
        fecha: draft.fecha,
        horario: draft.horario,
        personas: draft.personas,
        ...draft.cliente,
        total,
        metodoPago: metodo,
        referenciaTransferencia: metodo === 'transferencia' ? transferencia.referencia : null,
        estado,
        creado: serverTimestamp(),
      })
      await registrarOcupacion({ fecha: draft.fecha, tourId: draft.tourId, personas: draft.personas })

      // Los datos del cliente (menos "notas", que es solo de esta reserva)
      // quedan guardados en su perfil para la próxima vez — por ejemplo el
      // teléfono, que no se pide al registrarse.
      if (auth.currentUser) {
        const { notas: _notas, ...datosPerfil } = draft.cliente
        await setDoc(doc(db, 'usuarios', auth.currentUser.uid), datosPerfil, { merge: true })
      }

      limpiarBorrador()
      setStatus('sent')
    } catch (err) {
      console.error('Error al procesar el pago:', err)
      setStatus('error')
    }
  }

  const handlePagar = (e) => {
    e.preventDefault()
    if (!listoParaPagar) return
    guardarReserva(metodo === 'tarjeta' ? 'pagado' : 'comprobante_pendiente')
  }

  const handlePagarMasTarde = () => {
    guardarReserva('pendiente')
  }

  if (status === 'sent') {
    return (
      <section className="section reservar">
        <div className="container reservar__success">
          <span className="reservar__success-icon">✓</span>
          <h1>¡Reserva recibida!</h1>
          <p>
            {metodo === 'transferencia'
              ? 'En cuanto validemos tu comprobante (2 a 4 horas hábiles) te enviaremos la confirmación final por correo.'
              : `Te escribiremos a ${draft.cliente?.correo ?? 'tu correo'} para confirmar los detalles de tu aventura.`}
          </p>
        </div>
      </section>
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
              <PaymentMethodTabs value={metodo} onChange={setMetodo} />

              {metodo === 'tarjeta' ? (
                <CardPaymentForm value={tarjeta} onChange={setTarjeta} />
              ) : (
                <TransferPaymentForm value={transferencia} onChange={setTransferencia} />
              )}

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
                  disabled={!listoParaPagar || status === 'sending'}
                  onClick={handlePagar}
                >
                  {status === 'sending' ? 'Procesando…' : 'Proceder al Pago'}
                  <IconArrowRight />
                </button>

                {metodo === 'transferencia' && (
                  <button
                    type="button"
                    className="btn btn-outline summary-card__cta-secondary"
                    disabled={status === 'sending'}
                    onClick={handlePagarMasTarde}
                  >
                    <IconClock />
                    Pagar más tarde
                  </button>
                )}
              </TourSummaryCard>
            </aside>
          </div>
        </div>
      </section>
    </>
  )
}
