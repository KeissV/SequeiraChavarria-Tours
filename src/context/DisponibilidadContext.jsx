import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase.js'
import { CUPO_POR_LANCHA, LANCHAS_DISPONIBLES } from '../utils/disponibilidad.js'

// Solo hay 2 lanchas: como mucho 2 tours *distintos* pueden salir el mismo
// día, y cada tour (sin importar cuántos grupos lo reserven) no puede pasar
// de 15 personas ese día. Este contexto lee disponibilidad/{fecha} (creada
// por src/utils/disponibilidad.js) y ofrece helpers para el calendario de
// reserva y el tope del contador de personas.
const DisponibilidadContext = createContext(null)

export function DisponibilidadProvider({ children }) {
  const [porFecha, setPorFecha] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'disponibilidad'),
      (snapshot) => {
        const siguiente = {}
        snapshot.docs.forEach((d) => {
          siguiente[d.id] = d.data().tours || {}
        })
        setPorFecha(siguiente)
        setLoading(false)
      },
      (err) => {
        console.error('Error al cargar la disponibilidad:', err)
        setLoading(false)
      }
    )
    return unsubscribe
  }, [])

  const value = useMemo(() => {
    // Tours con al menos 1 persona activa ese día (los que ya "ocupan" una lancha).
    const toursDelDia = (fecha) => {
      const tours = porFecha[fecha] || {}
      return Object.entries(tours)
        .filter(([, personas]) => personas > 0)
        .map(([tourId]) => tourId)
    }

    // Cuántas personas ya tiene ese tour reservadas ese día (0 si no hay nada).
    const ocupacion = (fecha, tourId) => Math.max(0, (porFecha[fecha] || {})[tourId] || 0)

    // Cupo que le queda a ese tour ese día (nunca negativo).
    const cupoRestante = (fecha, tourId) => Math.max(0, CUPO_POR_LANCHA - ocupacion(fecha, tourId))

    // Una fecha está bloqueada para un tour si: ya no le queda cupo a ese
    // tour ese día, o si ese día ya tiene 2 tours distintos y este no es
    // ninguno de esos 2 (no quedan lanchas libres para un tercer tour).
    const fechaBloqueada = (fecha, tourId) => {
      if (cupoRestante(fecha, tourId) <= 0) return true
      const ocupados = toursDelDia(fecha)
      if (ocupados.includes(tourId)) return false
      return ocupados.length >= LANCHAS_DISPONIBLES
    }

    return { porFecha, loading, toursDelDia, ocupacion, cupoRestante, fechaBloqueada }
  }, [porFecha, loading])

  return <DisponibilidadContext.Provider value={value}>{children}</DisponibilidadContext.Provider>
}

export function useDisponibilidad() {
  const ctx = useContext(DisponibilidadContext)
  if (!ctx) {
    throw new Error('useDisponibilidad debe usarse dentro de <DisponibilidadProvider>')
  }
  return ctx
}
