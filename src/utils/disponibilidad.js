import { collection, doc, getDocs, runTransaction } from 'firebase/firestore'
import { db } from '../firebase.js'

// capacidad de cada lancha, por día
export const CUPO_POR_LANCHA = 15
// si todavía no configuraste la colección "lanchas" (ver LanchasContext.jsx),
// asumo este número de siempre — así el sitio no se rompe por no tenerla sembrada
export const LANCHAS_DISPONIBLES = 2

const LANCHA_VACIA = { tourId: null, personas: 0, horario: null }

// disponibilidad/{fecha} guarda { lancha1: {tourId, personas, horario}, lancha2: {...} }.
// cada lancha se queda pegada al primer tour que la reserva ese día y solo
// suma más gente de ese mismo tour hasta llenarse. son puros números (y la
// hora), sin datos de clientes, para que se pueda leer público y calcular
// cupo/bloqueo de fechas aunque el usuario ni haya iniciado sesión todavía
function refDisponibilidad(fecha) {
  return doc(db, 'disponibilidad', fecha)
}

// saca las 2 lanchas del documento guardado en Firestore. si el documento
// todavía no existe (nadie ha reservado nada ese día) devuelve las dos vacías
export function leerLanchas(data) {
  return [data?.lancha1 || LANCHA_VACIA, data?.lancha2 || LANCHA_VACIA]
}

// cuántas lanchas están activas ahora mismo (no dañadas / fuera de
// servicio), leyendo directo de Firestore. lo uso adentro de
// registrarOcupacion para no depender de que quien llame ya tenga ese dato
// a mano (por ejemplo cancelarPorVencimiento, que corre fuera de un
// componente de React y no puede usar el hook useLanchas)
async function contarLanchasActivas() {
  const snap = await getDocs(collection(db, 'lanchas'))
  if (snap.empty) return LANCHAS_DISPONIBLES
  return snap.docs.filter((d) => d.data().activa !== false).length
}

// cuánta gente puedo meter de una sola vez para ese tour ese día: si el tour
// ya tiene una lancha con espacio, al menos ese espacio — y si además hay
// menos lanchas ocupadas que lanchas activas, dejo el cupo completo, porque
// un grupo que no entra en la primera se puede pasar entero a la segunda.
//
// OJO: cuento "cuántas lanchas ya tienen tour asignado" y lo comparo contra
// numLanchasActivas, en vez de fijarme en el índice (lancha1 vs lancha2).
// esto importa cuando el admin desactiva una lancha un día que ya tenía las
// dos ocupadas: no quiero que el sistema mire nada más el primer puesto y
// se le "olvide" que el segundo también tiene gente real reservada
export function calcularCupoRestante(lanchas, tourId, numLanchasActivas = LANCHAS_DISPONIBLES) {
  const espacioPropio = lanchas.reduce(
    (max, l) => (l.tourId === tourId ? Math.max(max, CUPO_POR_LANCHA - l.personas) : max),
    0
  )
  const lanchasOcupadas = lanchas.filter((l) => l.tourId).length
  const hayLibre = lanchasOcupadas < numLanchasActivas
  return hayLibre ? CUPO_POR_LANCHA : espacioPropio
}

// suma un grupo de gente a una lancha para ese tour y esa fecha. va en
// transacción para que dos reservas al mismo tiempo no se pisen y terminen
// metiendo más gente de la que realmente cabe. usa la misma cuenta de
// "lanchas ocupadas vs. lanchas activas" que calcularCupoRestante, para que
// nunca se abra un puesto nuevo si ya no queda ninguna lancha activa libre.
//
// sobre la hora: la lancha sale una sola vez, no puede devolverse a
// recoger más gente a otra hora. entonces la hora se fija con el PRIMER
// grupo que reserva ese tour ese día — cualquier grupo que se sume después
// a la misma lancha queda pegado a esa misma hora, sin importar qué hora
// haya pedido (por eso la función devuelve la hora real que quedó
// asignada, para que quien llama pueda corregir lo que le muestra al
// cliente si pidió una distinta)
export async function registrarOcupacion({ fecha, tourId, personas, horario }) {
  if (!fecha || !tourId || !personas) return
  const numLanchasActivas = await contarLanchasActivas()
  const ref = refDisponibilidad(fecha)
  let horarioAsignado = horario ?? null

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    const lanchas = leerLanchas(snap.data())

    // primero reviso si cabe en una lancha que ya va con este mismo tour
    let idx = lanchas.findIndex((l) => l.tourId === tourId && CUPO_POR_LANCHA - l.personas >= personas)

    if (idx !== -1) {
      // ya hay gente de este tour en esa lancha ese día: me quedo con la
      // hora que ya tenía fijada, no con la que pidió este grupo nuevo
      horarioAsignado = lanchas[idx].horario || horarioAsignado
      lanchas[idx] = { ...lanchas[idx], personas: lanchas[idx].personas + personas }
    } else {
      // si no, y todavía no están ocupadas todas las lanchas activas, agarro una libre
      const lanchasOcupadas = lanchas.filter((l) => l.tourId).length
      if (lanchasOcupadas < numLanchasActivas) {
        idx = lanchas.findIndex((l) => !l.tourId)
      }
      if (idx === -1) throw new Error('Ese día ya no tiene cupo disponible para este tour.')
      lanchas[idx] = { tourId, personas: lanchas[idx].personas + personas, horario: horarioAsignado }
    }

    tx.set(ref, { lancha1: lanchas[0], lancha2: lanchas[1] }, { merge: true })
  })

  return horarioAsignado
}

// hace lo contrario a registrarOcupacion: le quita gente a la lancha de ese
// tour cuando se cancela o se cambia de fecha una reserva. esto no revisa
// si la lancha sigue activa a propósito — si ya tenía gente asignada antes
// de dañarse, esa reserva se tiene que poder liberar igual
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
      // si queda en 0 la dejo libre del todo (y la hora fijada se olvida,
      // para que el próximo grupo pueda fijar una nueva); si queda gente
      // del mismo tour, mantengo la hora que ya tenía
      lanchas[i] = personasNuevas > 0 ? { tourId, personas: personasNuevas, horario: lanchas[i].horario } : LANCHA_VACIA
      restante -= quitar
    }
    tx.set(ref, { lancha1: lanchas[0], lancha2: lanchas[1] }, { merge: true })
  })
}
