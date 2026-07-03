import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase.js'

const AuthContext = createContext({
  user: null,
  perfil: null,
  esAdmin: false,
  loading: true,
  perfilLoading: true,
  logout: async () => {},
})

// Provee el estado de sesión (usuario de Firebase Auth) y su perfil de
// Firestore (usuarios/{uid}, incluye el rol) a toda la app. Mientras
// "loading" es true no sabemos aún si hay sesión, así que las rutas
// protegidas esperan antes de decidir si redirigen a /login. "perfilLoading"
// distingue "todavía no llegó el perfil" de "el usuario no tiene perfil",
// para que AdminRoute no redirija de más apenas se recarga la página.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [perfil, setPerfil] = useState(null)
  const [loading, setLoading] = useState(true)
  const [perfilLoading, setPerfilLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser)
      setLoading(false)
      if (!firebaseUser) {
        setPerfil(null)
        setPerfilLoading(false)
      }
    })
    return unsubscribe
  }, [])

  useEffect(() => {
    if (!user) return
    setPerfilLoading(true)

    const unsubscribe = onSnapshot(
      doc(db, 'usuarios', user.uid),
      (snapshot) => {
        setPerfil(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null)
        setPerfilLoading(false)
      },
      (err) => {
        console.error('Error al cargar el perfil del usuario:', err)
        setPerfil(null)
        setPerfilLoading(false)
      }
    )
    return unsubscribe
  }, [user])

  const logout = () => signOut(auth)

  return (
    <AuthContext.Provider
      value={{ user, perfil, esAdmin: perfil?.rol === 'admin', loading, perfilLoading, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
