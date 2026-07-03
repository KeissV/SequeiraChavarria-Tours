import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore'
import { db } from '../firebase.js'
import { useLimpiarMensajesViejos } from '../utils/limpieza.js'

// los mensajes que llegan desde el formulario de Contacto (colección "mensajes")
const AdminMensajesContext = createContext(null)

export function AdminMensajesProvider({ children }) {
  const [mensajes, setMensajes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const q = query(collection(db, 'mensajes'), orderBy('creado', 'desc'))
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setMensajes(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (err) => {
        console.error('Error al cargar los mensajes:', err)
        setLoading(false)
      }
    )
    return unsubscribe
  }, [])

  useLimpiarMensajesViejos(mensajes)

  const value = useMemo(
    () => ({
      mensajes,
      loading,
      noLeidos: mensajes.filter((m) => !m.leido).length,
      marcarLeido: (id) => updateDoc(doc(db, 'mensajes', id), { leido: true }),
      marcarTodosLeidos: () =>
        Promise.all(mensajes.filter((m) => !m.leido).map((m) => updateDoc(doc(db, 'mensajes', m.id), { leido: true }))),
      eliminarMensaje: (id) => deleteDoc(doc(db, 'mensajes', id)),
    }),
    [mensajes, loading]
  )

  return <AdminMensajesContext.Provider value={value}>{children}</AdminMensajesContext.Provider>
}

// atajo para leer los mensajes de contacto desde cualquier pantalla del admin
export function useAdminMensajes() {
  const ctx = useContext(AdminMensajesContext)
  if (!ctx) {
    throw new Error('useAdminMensajes debe usarse dentro de <AdminMensajesProvider>')
  }
  return ctx
}
