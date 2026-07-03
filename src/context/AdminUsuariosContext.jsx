import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { collection, deleteDoc, doc, onSnapshot, updateDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

// esto alimenta la pantalla "Gestión de Usuarios". lee la colección
// "usuarios" (un documento por uid de Firebase Auth) y separa clientes de
// administradores según el campo "rol"
const AdminUsuariosContext = createContext(null)

export function AdminUsuariosProvider({ children }) {
  const [usuarios, setUsuarios] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'usuarios'),
      (snapshot) => {
        setUsuarios(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (err) => {
        console.error('Error al cargar los usuarios:', err)
        setLoading(false)
      }
    )
    return unsubscribe
  }, [])

  const value = useMemo(() => {
    const clientes = usuarios.filter((u) => u.rol !== 'admin')
    const administradores = usuarios.filter((u) => u.rol === 'admin')
    return {
      clientes,
      administradores,
      loading,
      actualizarAdministrador: (id, datos) => updateDoc(doc(db, 'usuarios', id), datos),
      // esto solo borra el perfil en Firestore (le quita el acceso al panel).
      // la cuenta de Firebase Auth sigue existiendo — borrarla de verdad
      // necesita el Admin SDK con Cloud Functions, y eso no lo tengo en un
      // proyecto de plan Spark sin backend propio
      eliminarAdministrador: (id) => deleteDoc(doc(db, 'usuarios', id)),
    }
  }, [usuarios, loading])

  return <AdminUsuariosContext.Provider value={value}>{children}</AdminUsuariosContext.Provider>
}

// atajo para leer clientes/administradores desde cualquier pantalla del admin
export function useAdminUsuarios() {
  const ctx = useContext(AdminUsuariosContext)
  if (!ctx) {
    throw new Error('useAdminUsuarios debe usarse dentro de <AdminUsuariosProvider>')
  }
  return ctx
}
