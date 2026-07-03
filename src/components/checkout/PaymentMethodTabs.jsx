import { IconCard, IconBank } from './CheckoutIcons.jsx'

const METODOS = [
  { id: 'tarjeta', label: 'Tarjeta', icon: IconCard },
  { id: 'transferencia', label: 'Transferencia / SINPE', icon: IconBank },
]

export default function PaymentMethodTabs({ value, onChange }) {
  return (
    <div className="payment-tabs" role="tablist" aria-label="Método de pago">
      {METODOS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={value === id}
          className={`payment-tabs__btn ${value === id ? 'is-active' : ''}`}
          onClick={() => onChange(id)}
        >
          <Icon />
          {label}
        </button>
      ))}
    </div>
  )
}
