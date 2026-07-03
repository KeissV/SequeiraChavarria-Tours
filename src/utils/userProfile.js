import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

// Crea (o completa) el documento usuarios/{uid} la primera vez que una
// cuenta de Firebase Auth aparece en la app: al registrarse con
// correo/contraseña (con los datos del formulario) o al entrar/registrarse
// con Google (donde no hay formulario previo, así que se usa lo que
// Google ya sabe). Nunca pisa un perfil existente ni permite asignar
// rol "admin" desde el cliente. Devuelve true si creó un perfil nuevo,
// para que el que llama sepa si le falta pedir la cédula (p. ej. Google).
export async function ensureUserProfile(user, datos = {}) {
  const ref = doc(db, 'usuarios', user.uid)
  const existente = await getDoc(ref)
  if (existente.exists()) return false

  await setDoc(ref, {
    uid: user.uid,
    nombre: datos.nombre || user.displayName || '',
    cedula: datos.cedula || '',
    tipoCedula: datos.tipoCedula || 'cedula',
    correo: user.email || '',
    telefono: datos.telefono || '',
    nacionalidad: datos.nacionalidad || '',
    rol: 'cliente',
    fechaRegistro: serverTimestamp(),
    ultimoAcceso: serverTimestamp(),
  })
  return true
}

// Lee el rol de usuarios/{uid} justo después de iniciar sesión, para poder
// decidir a dónde mandar a la persona (panel de admin vs sitio de clientes).
export async function fetchUserRole(uid) {
  const snapshot = await getDoc(doc(db, 'usuarios', uid))
  return snapshot.exists() ? snapshot.data().rol : null
}
