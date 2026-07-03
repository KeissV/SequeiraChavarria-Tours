import { doc, increment, setDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

// Capacidad máxima de personas por tour en un mismo día (una lancha).
export const CUPO_POR_LANCHA = 15
// Cantidad de lanchas disponibles: como mucho ese número de tours
// *distintos* pueden salir el mismo día.
export const LANCHAS_DISPONIBLES = 2

// disponibilidad/{fecha} guarda { tours: { [tourId]: personasOcupadas } }.
// Solo números, sin datos de clientes, para poder leerse públicamente y
// calcular cupo/bloqueo de fechas antes incluso de iniciar sesión.
function refDisponibilidad(fecha) {
  return doc(db, 'disponibilidad', fecha)
}

export async function registrarOcupacion({ fecha, tourId, personas }) {
  if (!fecha || !tourId || !personas) return
  await setDoc(refDisponibilidad(fecha), { [`tours.${tourId}`]: increment(personas) }, { merge: true })
}

export async function liberarOcupacion({ fecha, tourId, personas }) {
  if (!fecha || !tourId || !personas) return
  await setDoc(refDisponibilidad(fecha), { [`tours.${tourId}`]: increment(-personas) }, { merge: true })
}
