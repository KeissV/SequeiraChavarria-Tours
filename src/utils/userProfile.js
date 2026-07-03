import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

// crea (o completa) usuarios/{uid} la primera vez que una cuenta de Firebase
// Auth aparece en la app: al registrarse con correo/contraseña (uso los
// datos del formulario) o al entrar con Google (ahí no hay formulario
// previo, así que uso lo que Google ya tiene). nunca pisa un perfil que ya
// existe, ni deja asignar rol "admin" desde el cliente. devuelve true si
// creó un perfil nuevo, para que quien llame sepa si hay que pedir la
// cédula (típico caso: Google)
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

// lee el rol de usuarios/{uid} justo después del login, para saber a dónde
// mandar a la persona (panel de admin o sitio normal de clientes)
export async function fetchUserRole(uid) {
  const snapshot = await getDoc(doc(db, 'usuarios', uid))
  return snapshot.exists() ? snapshot.data().rol : null
}
