import { useRef } from 'react'
import { IconBank, IconCloudUpload } from './CheckoutIcons.jsx'

const CUENTA_IBAN = 'CR05010203040506070809'
const CUENTA_TITULAR = 'Sequeira Chavarría Tours'
const SINPE_NUMERO = '8888-8888'

// formulario de pago por transferencia/SINPE: muestra los datos de la cuenta
// y deja subir el comprobante. lo usan tanto Pago.jsx (al reservar) como
// MisReservas.jsx (cuando alguien paga una reserva que había dejado pendiente)
export default function TransferPaymentForm({ value, onChange, intentoEnviar = false }) {
  const fileInputRef = useRef(null)
  const referenciaVacia = intentoEnviar && !value.referencia.trim()
  const comprobanteVacio = intentoEnviar && !value.comprobante

  const handleReferenciaChange = (e) => {
    onChange((prev) => ({ ...prev, referencia: e.target.value }))
  }

  const handleFile = (file) => {
    if (!file) return
    onChange((prev) => ({ ...prev, comprobante: file }))
  }

  const handleDrop = (e) => {
    e.preventDefault()
    handleFile(e.dataTransfer.files?.[0])
  }

  return (
    <div className="card checkout-card">
      <div className="checkout-card__head">
        <h2 className="card__title">Detalles de Transferencia</h2>
        <span className="checkout-card__head-icons">
          <IconBank />
        </span>
      </div>

      <p className="checkout-transfer__intro">
        Realiza tu pago vía SINPE Móvil al número <strong>{SINPE_NUMERO}</strong> o mediante transferencia
        bancaria.
      </p>

      <div className="checkout-iban">
        <span className="checkout-iban__label">Cuenta IBAN (CR Colones)</span>
        <strong className="checkout-iban__number">{CUENTA_IBAN}</strong>
        <span className="checkout-iban__titular">A nombre de: {CUENTA_TITULAR}</span>
      </div>

      <div className="checkout-form">
        <label className={`field ${referenciaVacia ? 'is-vacio' : ''}`}>
          Número de Comprobante / Referencia
          <input
            type="text"
            name="referencia"
            placeholder="Ej: 123456789"
            value={value.referencia}
            onChange={handleReferenciaChange}
          />
        </label>

        <div>
          <span className="field-label">Sube tu comprobante (Imagen o PDF)</span>
          <button
            type="button"
            className={`checkout-dropzone ${comprobanteVacio ? 'is-vacio' : ''}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
          >
            <IconCloudUpload />
            <span className="checkout-dropzone__title">
              {value.comprobante ? value.comprobante.name : 'Haz clic para subir o arrastra'}
            </span>
            <span className="checkout-dropzone__hint">JPG, PNG o PDF (Máx. 5MB)</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            className="visually-hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>

        {(referenciaVacia || comprobanteVacio) && (
          <p className="form-note form-note--error">
            Subí tu comprobante y escribí el número de referencia para continuar — ambos son obligatorios.
          </p>
        )}

        <p className="checkout-note checkout-note--info">
          Una vez recibido el comprobante, nuestro equipo lo revisa (2 a 4 horas hábiles) y te avisamos por la
          campana de notificaciones si tu pago fue aprobado o rechazado.
        </p>
      </div>
    </div>
  )
}
