import { useEffect, useRef } from 'react'
import { addDoc, collection, doc, runTransaction, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase.js'
import { liberarOcupacion } from './disponibilidad.js'

// reglas de reembolso (las mismas que puse en la sección de Políticas de Mis Reservas):
// 72h+ antes = devuelvo todo, entre 48 y 72h = la mitad, menos de 48h = nada
export const HORAS_REEMBOLSO_COMPLETO = 72
export const HORAS_REEMBOLSO_PARCIAL = 48
export const PORCENTAJE_REEMBOLSO_PARCIAL = 50

// si eligió "pagar después" y no sube comprobante en este plazo, se cancela sola
export const HORAS_MAXIMAS_PAGO = 24

// arma un Date real juntando "2026-07-08" + "08:00 AM", para poder calcular la anticipación
function fechaHoraTour(fecha, horario) {
  if (!fecha) return null
  const [y, m, d] = fecha.split('-').map(Number)
  if (!y || !m || !d) return null

  let horas = 0
  let minutos = 0
  const match = horario?.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i)
  if (match) {
    horas = Number(match[1]) % 12
    minutos = Number(match[2])
    if (/pm/i.test(match[3] || '')) horas += 12
  }
  return new Date(y, m - 1, d, horas, minutos)
}

// horas de anticipación y el % de reembolso que le toca según esas horas
export function calcularReembolso(fecha, horario) {
  const fechaTour = fechaHoraTour(fecha, horario)
  if (!fechaTour) return { horas: null, porcentaje: 0 }
  const horas = (fechaTour.getTime() - Date.now()) / (1000 * 60 * 60)
  const porcentaje =
    horas >= HORAS_REEMBOLSO_COMPLETO ? 100 : horas >= HORAS_REEMBOLSO_PARCIAL ? PORCENTAJE_REEMBOLSO_PARCIAL : 0
  return { horas, porcentaje }
}

// el texto que le llega al cliente por la campana cuando se le cancela o rechaza la reserva
export function mensajeCancelacion({ tourNombre, fecha, motivo, estadoAnterior, reembolsoPorcentaje, total }) {
  const base = `Tu reserva para "${tourNombre}" (${fecha}) fue cancelada.`

  if (motivo === 'pago_rechazado') {
    return `${base} El comprobante que enviaste no pudo ser validado, así que no corresponde reembolso. Si creés que es un error, contactanos.`
  }
  if (estadoAnterior !== 'pagado' && estadoAnterior !== 'comprobante_pendiente') {
    return base
  }

  const monto = Number(total || 0) * ((reembolsoPorcentaje || 0) / 100)
  if (reembolsoPorcentaje === 100) {
    return `${base} Como cancelaste con 72 horas o más de anticipación, te vamos a reembolsar el 100% ($${monto.toFixed(2)}).`
  }
  if (reembolsoPorcentaje === 50) {
    return `${base} Como cancelaste entre 48 y 72 horas antes del tour, corresponde un reembolso del 50% ($${monto.toFixed(2)}).`
  }
  return `${base} Como cancelaste con menos de 48 horas de anticipación, no corresponde reembolso según nuestra política.`
}

// true si sigue "pendiente" y ya pasaron las 24h sin comprobante
// (en cuanto sube comprobante cambia de estado y ya no cuenta acá)
export function reservaVencida(reserva) {
  if (reserva.estado !== 'pendiente') return false
  const creadoMs = reserva.creado?.toMillis?.()
  if (!creadoMs) return false
  return Date.now() - creadoMs > HORAS_MAXIMAS_PAGO * 60 * 60 * 1000
}

// cancela una reserva vencida. va en transacción por si el cliente y yo tenemos
// la página abierta al mismo tiempo y los dos disparan la cancelación — así solo
// pasa una vez y no se libera el cupo doble
export async function cancelarPorVencimiento(reservaId) {
  const ref = doc(db, 'reservas', reservaId)
  let datosParaLiberar = null
  let datosParaAvisar = null

  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref)
    if (!snap.exists()) return
    const reserva = snap.data()
    if (!reservaVencida(reserva)) return

    tx.update(ref, {
      estado: 'cancelada',
      estadoAntesDeCancelar: 'pendiente',
      canceladoEn: serverTimestamp(),
      motivoCancelacion: 'pago_no_realizado',
    })
    datosParaLiberar = { fecha: reserva.fecha, tourId: reserva.tourId, personas: reserva.personas }
    if (reserva.uid) {
      datosParaAvisar = { uid: reserva.uid, tourNombre: reserva.tourNombre, fecha: reserva.fecha }
    }
  })

  if (datosParaLiberar) {
    await liberarOcupacion(datosParaLiberar)
  }

  if (datosParaAvisar) {
    // las reglas de Firestore solo dejan que un admin cree notificaciones, así que
    // esto solo funciona si quien tiene la pestaña abierta es una cuenta de admin.
    // si el que cancela es el mismo cliente no pasa nada, ya lo está viendo en pantalla
    try {
      await addDoc(collection(db, 'notificaciones'), {
        uid: datosParaAvisar.uid,
        reservaId,
        leida: false,
        tipo: 'cancelacion',
        mensaje: `Tu reserva para "${datosParaAvisar.tourNombre}" (${datosParaAvisar.fecha}) se canceló automáticamente por no completar el pago dentro de las 24 horas.`,
        creado: serverTimestamp(),
      })
    } catch (err) {
      console.error('No se pudo crear la notificación de cancelación automática:', err)
    }
  }
}

// se llama desde cualquier pantalla que ya tenga cargada una lista de reservas
// (admin o Mis Reservas): revisa vencidas al entrar y cada 5 min mientras la
// pestaña siga abierta. no tengo Cloud Functions (uso el plan gratis de Firebase)
// así que no hay forma de correr esto de verdad en segundo plano — esto es lo
// más parecido a un cron que puedo hacer sin pagar
export function useAutoCancelarVencidas(reservas) {
  const reservasRef = useRef(reservas)
  reservasRef.current = reservas

  useEffect(() => {
    const revisar = () => {
      reservasRef.current.filter(reservaVencida).forEach((r) => {
        cancelarPorVencimiento(r.id).catch((err) => console.error('Error al cancelar por vencimiento:', err))
      })
    }
    revisar()
    const intervalo = setInterval(revisar, 5 * 60 * 1000)
    return () => clearInterval(intervalo)
  }, [])
}
