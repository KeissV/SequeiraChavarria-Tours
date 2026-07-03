import { initializeApp, deleteApp, getApps } from 'firebase/app'
import { createUserWithEmailAndPassword, getAuth, sendPasswordResetEmail, signOut } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, firebaseConfig } from '../firebase.js'

// crear un admin implica dar de alta una cuenta nueva en Firebase Auth. si
// uso la instancia normal de "auth" para eso, createUserWithEmailAndPassword
// deja automáticamente la sesión iniciada como la cuenta nueva — o sea, me
// saca de mi propia sesión de admin. para evitar eso, creo la cuenta con una
// segunda instancia de la app (con su propio Auth aparte), que se descarta
// apenas termina
async function crearCuentaSinPerderSesion(correo, passwordTemporal) {
  const nombreApp = `admin-provisioning-${Date.now()}`
  const appSecundaria = initializeApp(firebaseConfig, nombreApp)
  try {
    const authSecundaria = getAuth(appSecundaria)
    const credenciales = await createUserWithEmailAndPassword(authSecundaria, correo, passwordTemporal)
    const uid = credenciales.user.uid
    await signOut(authSecundaria)
    return uid
  } finally {
    await deleteApp(appSecundaria)
  }
}

// inventa una contraseña temporal random, solo para poder crear la cuenta —
// nunca se usa de verdad porque después se manda el correo para cambiarla
function passwordTemporalAleatoria() {
  return `Sgt-${Math.random().toString(36).slice(2, 10)}!${Math.floor(Math.random() * 100)}`
}

// crea la cuenta de Auth + el perfil en usuarios/{uid} con rol "admin", y le
// manda al nuevo admin un correo para que ponga su propia contraseña (esa
// contraseña temporal de acá arriba nunca la vemos ni se la compartimos a nadie)
export async function crearAdministrador({ nombre, correo, cedula = '' }) {
  const uid = await crearCuentaSinPerderSesion(correo, passwordTemporalAleatoria())

  await setDoc(doc(db, 'usuarios', uid), {
    uid,
    nombre,
    correo,
    cedula,
    tipoCedula: 'cedula',
    telefono: '',
    nacionalidad: '',
    rol: 'admin',
    fechaRegistro: serverTimestamp(),
    ultimoAcceso: serverTimestamp(),
  })

  await sendPasswordResetEmail(auth, correo)

  return uid
}

// por si queda alguna app secundaria sin limpiar (por ejemplo si se cerró la
// pestaña justo a la mitad de crear un admin)
export function limpiarAppsSecundarias() {
  getApps()
    .filter((app) => app.name.startsWith('admin-provisioning-'))
    .forEach((app) => deleteApp(app).catch(() => {}))
}
