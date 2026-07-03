import { doc, runTransaction } from 'firebase/firestore'
import { db } from '../firebase.js'

// capacidad de cada lancha, por día
export const CUPO_POR_LANCHA = 15
// solo tengo 2 lanchas, así que como mucho salen 2 tours (iguales o distintos) el mismo día
export const LANCHAS_DISPONIBLES = 2

const LANCHA_VACIA = { tourId: null, personas: 0 }

// disponibilidad/{fecha} guarda { lancha1: {tourId, personas}, lancha2: {...} }.
// cada lancha se queda pegada al primer tour que la reserva ese día y solo
// suma más gente de ese mismo tour hasta llenarse. son puros números, sin
// datos de clientes, para que se pueda leer público y calcular cupo/bloqueo
// de fechas aunque el usuario ni haya iniciado sesión todavía
function refDisponibilidad(fecha) {
  return doc(db, 'disponibilidad', fecha)
}

// saca las 2 lanchas del documento guardado en Firestore. si el documento
// todavía no existe (nadie ha reservado nada ese día) devuelve las dos vacías
function leerLanchas(data) {
  return [data?.lancha1 || LANCHA_VACIA, data?.lancha2 || LANCHA_VACIA]
}

// cuánta gente puedo meter de una sola vez para ese tour ese día: si el tour
// ya tiene una lancha con espacio, al menos ese espacio — y si además queda
// una lancha libre, dejo el cupo completo, porque un grupo que no entra en
// la primera se puede pasar entero a la segunda
export function calcularCupoRestante(lanchas, tourId) {
  const espacioPropio = lanchas.reduce(
    (max, l) => (l.tourId === tourId ? Math.max(max, CUPO_POR_LANCHA - l.personas) : max),
    0
  )
  const hayLibre = lanchas.some((l) => !l.tourId)
  return hayLibre ? CUPO_POR_LANCHA : espacioPropio
}

// suma un grupo de gente a una lancha para ese tour y esa fecha. va en
// transacción para que dos reservas al mismo tiempo no se pisen y terminen
// metiendo más gente de la que realmente cabe
export async function registrarOcupacion({ fecha, tourId, personas }) {
  if (!fecha || !tourId || !personas) return
  const ref = refDisponibilidad(fecha)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    const lanchas = leerLanchas(snap.data())

    // primero reviso si cabe en una lancha que ya va con este mismo tour
    let idx = lanchas.findIndex((l) => l.tourId === tourId && CUPO_POR_LANCHA - l.personas >= personas)
    // si no, busco una lancha libre para asignársela a este tour
    if (idx === -1) idx = lanchas.findIndex((l) => !l.tourId)
    if (idx === -1) throw new Error('Ese día ya no tiene cupo disponible para este tour.')

    lanchas[idx] = { tourId, personas: lanchas[idx].personas + personas }
    tx.set(ref, { lancha1: lanchas[0], lancha2: lanchas[1] }, { merge: true })
  })
}

// hace lo contrario a registrarOcupacion: le quita gente a la lancha de ese
// tour cuando se cancela o se cambia de fecha una reserva
export async function liberarOcupacion({ fecha, tourId, personas }) {
  if (!fecha || !tourId || !personas) return
  const ref = refDisponibilidad(fecha)
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    const lanchas = leerLanchas(snap.data())

    let restante = personas
    for (let i = 0; i < lanchas.length && restante > 0; i++) {
      if (lanchas[i].tourId !== tourId || lanchas[i].personas <= 0) continue
      const quitar = Math.min(restante, lanchas[i].personas)
      const personasNuevas = lanchas[i].personas - quitar
      // si queda en 0 la dejo libre del todo, para que se pueda asignar a otro tour
      lanchas[i] = personasNuevas > 0 ? { tourId, personas: personasNuevas } : LANCHA_VACIA
      restante -= quitar
    }
    tx.set(ref, { lancha1: lanchas[0], lancha2: lanchas[1] }, { merge: true })
  })
}
