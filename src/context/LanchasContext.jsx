import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { collection, doc, onSnapshot, updateDoc } from 'firebase/firestore'
import { db } from '../firebase.js'
import { LANCHAS_DISPONIBLES } from '../utils/disponibilidad.js'

const LanchasContext = createContext(null)

// la flota real de lanchas. cada una se puede desactivar desde el panel de
// admin (por ejemplo si se daña y queda en el taller) para que ese día el
// sistema deje de asignarle tours nuevos — ver utils/disponibilidad.js, que
// usa "activas.length" para saber cuántos cupos hay disponibles por día.
// si la colección todavía no se sembró (queda vacía), asumo las 2 lanchas
// de siempre para no bloquear el sitio entero por accidente.
export function LanchasProvider({ children }) {
  const [lanchas, setLanchas] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'lanchas'),
      (snapshot) => {
        setLanchas(
          snapshot.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.nombre.localeCompare(b.nombre))
        )
        setLoading(false)
      },
      (err) => {
        console.error('Error al cargar las lanchas:', err)
        setLoading(false)
      }
    )
    return unsubscribe
  }, [])

  const value = useMemo(() => {
    const activas = lanchas.filter((l) => l.activa !== false)
    return {
      lanchas,
      loading,
      numActivas: lanchas.length === 0 ? LANCHAS_DISPONIBLES : activas.length,
      // prende o apaga una lancha (el switch del panel "Lanchas" en Gestión de Tours)
      toggleActiva: (id) => {
        const lancha = lanchas.find((l) => l.id === id)
        if (!lancha) return
        return updateDoc(doc(db, 'lanchas', id), { activa: !(lancha.activa !== false) })
      },
    }
  }, [lanchas, loading])

  return <LanchasContext.Provider value={value}>{children}</LanchasContext.Provider>
}

// atajo para leer la flota de lanchas desde cualquier componente
export function useLanchas() {
  const ctx = useContext(LanchasContext)
  if (!ctx) {
    throw new Error('useLanchas debe usarse dentro de <LanchasProvider>')
  }
  return ctx
}
