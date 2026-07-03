import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

// Mensajes que llegan desde el formulario de Contacto (colección "mensajes").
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

  const value = useMemo(
    () => ({
      mensajes,
      loading,
      noLeidos: mensajes.filter((m) => !m.leido).length,
      marcarLeido: (id) => updateDoc(doc(db, 'mensajes', id), { leido: true }),
      eliminarMensaje: (id) => deleteDoc(doc(db, 'mensajes', id)),
    }),
    [mensajes, loading]
  )

  return <AdminMensajesContext.Provider value={value}>{children}</AdminMensajesContext.Provider>
}

export function useAdminMensajes() {
  const ctx = useContext(AdminMensajesContext)
  if (!ctx) {
    throw new Error('useAdminMensajes debe usarse dentro de <AdminMensajesProvider>')
  }
  return ctx
}
