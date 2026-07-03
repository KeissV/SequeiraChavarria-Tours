import { initializeApp, deleteApp, getApps } from 'firebase/app'
import { createUserWithEmailAndPassword, getAuth, sendPasswordResetEmail, signOut } from 'firebase/auth'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { auth, db, firebaseConfig } from '../firebase.js'

// Crear un administrador implica dar de alta una cuenta nueva en Firebase
// Auth. Si se usara la instancia normal de "auth" para eso,
// createUserWithEmailAndPassword deja automáticamente la sesión iniciada
// como la cuenta nueva — es decir, saca al admin actual de su propia
// sesión. Para evitarlo, la cuenta se crea con una segunda instancia de la
// app (con su propio Auth, aislado), que se descarta apenas termina.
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

function passwordTemporalAleatoria() {
  return `Sgt-${Math.random().toString(36).slice(2, 10)}!${Math.floor(Math.random() * 100)}`
}

// Crea la cuenta de Auth + el perfil en usuarios/{uid} con rol "admin", y le
// manda al nuevo administrador un correo para que defina su propia
// contraseña (nunca la vemos ni la compartimos nosotros).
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

// Por si queda alguna instancia secundaria sin limpiar (p. ej. si la
// pestaña se cerró en medio de la operación anterior).
export function limpiarAppsSecundarias() {
  getApps()
    .filter((app) => app.name.startsWith('admin-provisioning-'))
    .forEach((app) => deleteApp(app).catch(() => {}))
}
