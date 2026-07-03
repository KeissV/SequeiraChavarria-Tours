import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { arrayRemove, arrayUnion, doc, onSnapshot, setDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

// Horarios de salida: son los mismos para todos los tours (un solo
// documento compartido, horarios/general), en vez de una lista propia por
// tour. El panel de admin (botón "Horarios" en Gestión de Tours) los
// administra; el catálogo y la reserva solo los leen.
const HorariosContext = createContext(null)

const REF_HORARIOS = 'general'

export function HorariosProvider({ children }) {
  const [horas, setHoras] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onSnapshot(
      doc(db, 'horarios', REF_HORARIOS),
      (snapshot) => {
        setHoras(snapshot.exists() ? snapshot.data().horas || [] : [])
        setLoading(false)
      },
      (err) => {
        console.error('Error al cargar los horarios:', err)
        setLoading(false)
      }
    )
    return unsubscribe
  }, [])

  const value = useMemo(
    () => ({
      horas,
      loading,
      agregarHora: (hora) =>
        setDoc(doc(db, 'horarios', REF_HORARIOS), { horas: arrayUnion(hora) }, { merge: true }),
      quitarHora: (hora) =>
        setDoc(doc(db, 'horarios', REF_HORARIOS), { horas: arrayRemove(hora) }, { merge: true }),
    }),
    [horas, loading]
  )

  return <HorariosContext.Provider value={value}>{children}</HorariosContext.Provider>
}

export function useHorarios() {
  const ctx = useContext(HorariosContext)
  if (!ctx) {
    throw new Error('useHorarios debe usarse dentro de <HorariosProvider>')
  }
  return ctx
}
