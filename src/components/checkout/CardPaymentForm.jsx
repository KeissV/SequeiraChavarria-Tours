import { IconCard, IconLockSmall, IconShield } from './CheckoutIcons.jsx'

export default function CardPaymentForm({ value, onChange }) {
  const handleChange = (e) => {
    const { name, value: val } = e.target
    onChange((prev) => ({ ...prev, [name]: val }))
  }

  return (
    <div className="card checkout-card">
      <div className="checkout-card__head">
        <h2 className="card__title">Detalles de la Tarjeta</h2>
        <span className="checkout-card__head-icons">
          <IconCard />
          <IconLockSmall />
        </span>
      </div>

      <div className="checkout-form">
        <label className="field">
          Nombre del Titular
          <input
            type="text"
            name="nombreTitular"
            placeholder="Como aparece en la tarjeta"
            value={value.nombreTitular}
            onChange={handleChange}
            autoComplete="cc-name"
          />
        </label>

        <label className="field">
          Número de Tarjeta
          <span className="checkout-input-icon">
            <input
              type="text"
              inputMode="numeric"
              name="numeroTarjeta"
              placeholder="0000 0000 0000 0000"
              value={value.numeroTarjeta}
              onChange={handleChange}
              autoComplete="cc-number"
              maxLength={19}
            />
            <IconLockSmall />
          </span>
        </label>

        <div className="checkout-row">
          <label className="field">
            Vencimiento
            <input
              type="text"
              name="vencimiento"
              placeholder="MM/AA"
              value={value.vencimiento}
              onChange={handleChange}
              autoComplete="cc-exp"
              maxLength={5}
            />
          </label>
          <label className="field">
            CVV
            <input
              type="text"
              inputMode="numeric"
              name="cvv"
              placeholder="123"
              value={value.cvv}
              onChange={handleChange}
              autoComplete="cc-csc"
              maxLength={4}
            />
          </label>
        </div>

        <p className="checkout-note">
          <IconShield />
          Tus datos están encriptados y procesados de forma segura mediante una pasarela certificada.
        </p>
      </div>
    </div>
  )
}
