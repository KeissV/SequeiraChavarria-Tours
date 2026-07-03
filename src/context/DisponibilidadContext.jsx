import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { collection, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase.js'
import { calcularCupoRestante } from '../utils/disponibilidad.js'
import { useLanchas } from './LanchasContext.jsx'

const LANCHA_VACIA = { tourId: null, personas: 0, horario: null }

// cada lancha activa se queda pegada al primer tour que la reserva ese día y
// sigue sumando gente de ese mismo tour hasta llenarse (15). si un grupo ya
// no cabe ahí y otra lancha activa sigue libre, esa se asigna al mismo tour
// para seguir vendiendo cupos. solo cuando todas las lanchas activas ya
// están asignadas (al mismo tour o a distintos) se bloquea la fecha para
// cualquier otro tour — y si hay una lancha desactivada (dañada, por
// ejemplo, ver LanchasContext.jsx), ni siquiera cuenta para esto. este
// contexto lee disponibilidad/{fecha} (que escribe utils/disponibilidad.js)
// y da los helpers que usa el calendario de reserva y el tope del contador
// de personas
const DisponibilidadContext = createContext(null)

export function DisponibilidadProvider({ children }) {
  const { numActivas } = useLanchas()
  const [porFecha, setPorFecha] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'disponibilidad'),
      (snapshot) => {
        const siguiente = {}
        snapshot.docs.forEach((d) => {
          const data = d.data()
          siguiente[d.id] = [data.lancha1 || LANCHA_VACIA, data.lancha2 || LANCHA_VACIA]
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
    const lanchasDe = (fecha) => porFecha[fecha] || [LANCHA_VACIA, LANCHA_VACIA]

    // gente ya reservada para ese tour ese día, sumando las dos lanchas si
    // ese tour llegó a ocupar ambas
    const ocupacion = (fecha, tourId) =>
      lanchasDe(fecha)
        .filter((l) => l.tourId === tourId)
        .reduce((total, l) => total + l.personas, 0)

    // cupo máximo que puedo reservar de una sola vez para ese tour ese día
    // (la lógica de asignación está en calcularCupoRestante, utils/disponibilidad.js).
    // le paso numActivas para que si hay una lancha apagada, el cupo y el
    // bloqueo del calendario respeten eso también
    const cupoRestante = (fecha, tourId) => calcularCupoRestante(lanchasDe(fecha), tourId, numActivas)

    // una fecha queda bloqueada para un tour si no le queda espacio en su
    // propia lancha ni hay ninguna lancha libre para asignarle
    const fechaBloqueada = (fecha, tourId) => cupoRestante(fecha, tourId) <= 0

    // la lancha no puede devolverse a recoger gente a otra hora, así que la
    // hora de salida queda fija con el primer grupo que reserva ese tour
    // ese día. esto devuelve esa hora (o null si todavía nadie reservó ese
    // tour ese día, y por lo tanto se puede elegir cualquier hora)
    const horarioFijado = (fecha, tourId) => {
      const lancha = lanchasDe(fecha).find((l) => l.tourId === tourId)
      return lancha?.horario || null
    }

    return { porFecha, loading, ocupacion, cupoRestante, fechaBloqueada, horarioFijado }
  }, [porFecha, loading, numActivas])

  return <DisponibilidadContext.Provider value={value}>{children}</DisponibilidadContext.Provider>
}

// atajo para leer el cupo/disponibilidad desde cualquier componente
export function useDisponibilidad() {
  const ctx = useContext(DisponibilidadContext)
  if (!ctx) {
    throw new Error('useDisponibilidad debe usarse dentro de <DisponibilidadProvider>')
  }
  return ctx
}
