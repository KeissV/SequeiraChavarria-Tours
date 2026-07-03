import './QuantityStepper.css'

// contador de "− 1 +" para elegir cuántas personas van en la reserva, con
// límites min/max que le pasa quien lo use (por ejemplo el cupo restante)
export default function QuantityStepper({ value, onChange, min = 1, max = 20 }) {
  const dec = () => onChange(Math.max(min, value - 1))
  const inc = () => onChange(Math.min(max, value + 1))

  return (
    <div className="qty-stepper">
      <button type="button" className="qty-stepper__btn" onClick={dec} disabled={value <= min} aria-label="Restar">
        −
      </button>
      <span className="qty-stepper__value">{value}</span>
      <button type="button" className="qty-stepper__btn" onClick={inc} disabled={value >= max} aria-label="Sumar">
        +
      </button>
    </div>
  )
}
