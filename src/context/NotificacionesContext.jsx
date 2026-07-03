import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { collection, doc, onSnapshot, query, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase.js'
import { useAuth } from './AuthContext.jsx'

// avisos para el cliente (cuando apruebo o rechazo su pago) que se crean desde
// context/AdminReservasContext.jsx, en la colección "notificaciones". no tengo
// correo ni push sin un backend propio, así que esta campana es el único
// aviso que le llega — ver components/common/NotifBell.jsx.
// la consulta solo filtra por "uid" (sin orderBy) para no necesitar un
// índice compuesto de Firestore; el orden por fecha lo hago acá mismo
const NotificacionesContext = createContext(null)

export function NotificacionesProvider({ children }) {
  const { user } = useAuth()
  const [notificaciones, setNotificaciones] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) {
      setNotificaciones([])
      setLoading(false)
      return
    }
    const q = query(collection(db, 'notificaciones'), where('uid', '==', user.uid))
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const lista = snapshot.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.creado?.toMillis?.() ?? 0) - (a.creado?.toMillis?.() ?? 0))
        setNotificaciones(lista)
        setLoading(false)
      },
      (err) => {
        console.error('Error al cargar las notificaciones:', err)
        setLoading(false)
      }
    )
    return unsubscribe
  }, [user])

  const value = useMemo(
    () => ({
      notificaciones,
      loading,
      noLeidas: notificaciones.filter((n) => !n.leida).length,
      marcarLeida: (id) => updateDoc(doc(db, 'notificaciones', id), { leida: true }),
      marcarTodasLeidas: () =>
        Promise.all(
          notificaciones.filter((n) => !n.leida).map((n) => updateDoc(doc(db, 'notificaciones', n.id), { leida: true }))
        ),
    }),
    [notificaciones, loading]
  )

  return <NotificacionesContext.Provider value={value}>{children}</NotificacionesContext.Provider>
}

// atajo para leer las notificaciones del cliente desde cualquier componente
export function useNotificaciones() {
  const ctx = useContext(NotificacionesContext)
  if (!ctx) {
    throw new Error('useNotificaciones debe usarse dentro de <NotificacionesProvider>')
  }
  return ctx
}
