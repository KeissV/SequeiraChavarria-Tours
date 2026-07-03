import { useMemo, useState } from 'react'

const DIAS = ['DO', 'LU', 'MA', 'MI', 'JU', 'VI', 'SA']
const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

function pad(n) {
  return String(n).padStart(2, '0')
}

// convierte un Date de JS al formato "AAAA-MM-DD" que uso en toda la app
export function toISODate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// calendario mensual para elegir la fecha del tour. los días sin cupo (según
// fechaBloqueada, ver context/DisponibilidadContext.jsx) salen en gris,
// tachados, y el botón queda deshabilitado — no se pueden ni tocar
export default function BookingCalendar({ fecha, onChange, tourId, fechaBloqueada, className = '' }) {
  const [mesVisible, setMesVisible] = useState(() => {
    const base = fecha ? new Date(fecha) : new Date()
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })

  const dias = useMemo(() => {
    const year = mesVisible.getFullYear()
    const month = mesVisible.getMonth()
    const primerDia = new Date(year, month, 1)
    const ultimoDia = new Date(year, month + 1, 0)
    const relleno = primerDia.getDay()
    const celdas = []
    for (let i = 0; i < relleno; i++) celdas.push(null)
    for (let d = 1; d <= ultimoDia.getDate(); d++) celdas.push(new Date(year, month, d))
    return celdas
  }, [mesVisible])

  const hoy = useMemo(() => {
    const t = new Date()
    t.setHours(0, 0, 0, 0)
    return t
  }, [])

  return (
    <div className={`calendar ${className}`}>
      <div className="calendar__head">
        <strong>
          {MESES[mesVisible.getMonth()]} {mesVisible.getFullYear()}
        </strong>
        <div className="calendar__nav">
          <button
            type="button"
            onClick={() => setMesVisible(new Date(mesVisible.getFullYear(), mesVisible.getMonth() - 1, 1))}
            aria-label="Mes anterior"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => setMesVisible(new Date(mesVisible.getFullYear(), mesVisible.getMonth() + 1, 1))}
            aria-label="Mes siguiente"
          >
            ›
          </button>
        </div>
      </div>

      <div className="calendar__weekdays">
        {DIAS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="calendar__grid">
        {dias.map((d, i) => {
          if (!d) return <span key={i} className="calendar__day is-empty" />
          const iso = toISODate(d)
          const pasado = d < hoy
          const bloqueada = !pasado && tourId && fechaBloqueada(iso, tourId)
          return (
            <button
              key={iso}
              type="button"
              className={`calendar__day ${fecha === iso ? 'is-selected' : ''} ${bloqueada ? 'is-bloqueada' : ''}`}
              disabled={pasado || bloqueada}
              title={bloqueada ? 'Sin cupo para este tour ese día' : undefined}
              onClick={() => onChange(iso)}
            >
              {d.getDate()}
            </button>
          )
        })}
      </div>
      <p className="calendar__nota">
        Los días en gris ya no tienen cupo disponible para este tour.
      </p>
    </div>
  )
}
