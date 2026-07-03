import { useEffect, useRef } from 'react'
import { collection, deleteDoc, deleteField, doc, getDocs, query, serverTimestamp, updateDoc, where } from 'firebase/firestore'
import { db } from '../firebase.js'

// cuántos días después del tour dejo la foto del comprobante antes de borrarla.
// es lo más pesado que guarda cada reserva (una imagen comprimida en base64,
// ~220KB) y una vez resuelta la reserva ya no hace falta seguir viéndola —
// esto es para que la base de datos no crezca sin control. se borra solo la
// imagen, el resto de la reserva (con todo el historial de reembolsos) queda igual
export const DIAS_RETENCION_COMPROBANTE = 90

// revisa una reserva y dice si ya toca borrarle la foto del comprobante:
// tiene que tener imagen guardada, estar resuelta (pagada o cancelada) y que
// ya hayan pasado los días de espera desde la fecha del tour
function comprobanteVencido(reserva) {
  if (!reserva.comprobanteUrl) return false
  if (reserva.estado !== 'pagado' && reserva.estado !== 'cancelada') return false
  if (!reserva.fecha) return false
  const fechaTour = new Date(reserva.fecha)
  if (Number.isNaN(fechaTour.getTime())) return false
  const diasPasados = (Date.now() - fechaTour.getTime()) / (1000 * 60 * 60 * 24)
  return diasPasados > DIAS_RETENCION_COMPROBANTE
}

// borra la imagen del comprobante de una reserva puntual y deja anotado
// cuándo se borró, para que el admin sepa que no es que nunca se subió nada
export async function limpiarComprobante(reservaId) {
  await updateDoc(doc(db, 'reservas', reservaId), {
    comprobanteUrl: deleteField(),
    comprobanteLimpiadoEn: serverTimestamp(),
  })
}

// se usa donde ya haya cargada la lista completa de reservas (el panel de
// admin): revisa comprobantes vencidos al entrar y cada 30 min mientras la
// pestaña siga abierta. mismo truco que useAutoCancelarVencidas en
// cancelacion.js — no tengo Cloud Functions, así que esto es lo que hay.
// acá no corre tanta prisa como el plazo de pago, por eso el intervalo es más largo
export function useLimpiarComprobantesViejos(reservas) {
  const reservasRef = useRef(reservas)
  reservasRef.current = reservas

  useEffect(() => {
    const revisar = () => {
      reservasRef.current.filter(comprobanteVencido).forEach((r) => {
        limpiarComprobante(r.id).catch((err) => console.error('Error al limpiar comprobante viejo:', err))
      })
    }
    revisar()
    const intervalo = setInterval(revisar, 30 * 60 * 1000)
    return () => clearInterval(intervalo)
  }, [])
}

// las notificaciones no tenían ningún límite, se iban a acumular para siempre.
// son livianas (solo texto) pero igual mejor no dejarlas crecer sin control.
// una vez leídas y pasado este tiempo ya cumplieron su función y se borran.
// las que siguen sin leer se quedan sin importar cuánto tiempo pase
export const DIAS_RETENCION_NOTIFICACION_LEIDA = 60

// busca todas las notificaciones ya leídas y borra las que están vencidas.
// filtro solo por "leida" en la consulta (es una igualdad simple, no pide
// índice compuesto); la antigüedad la reviso acá mismo antes de borrar
export async function limpiarNotificacionesViejas() {
  const snap = await getDocs(query(collection(db, 'notificaciones'), where('leida', '==', true)))
  const corte = Date.now() - DIAS_RETENCION_NOTIFICACION_LEIDA * 24 * 60 * 60 * 1000
  const vencidas = snap.docs.filter((d) => (d.data().creado?.toMillis?.() ?? 0) < corte)
  await Promise.all(vencidas.map((d) => deleteDoc(d.ref)))
}

// borrar notificaciones solo lo puede hacer un admin (ver firestore.rules),
// así que esta limpieza corre desde el panel — al entrar y cada hora mientras
// la pestaña siga abierta
export function useLimpiarNotificacionesViejas() {
  useEffect(() => {
    const revisar = () => {
      limpiarNotificacionesViejas().catch((err) => console.error('Error al limpiar notificaciones viejas:', err))
    }
    revisar()
    const intervalo = setInterval(revisar, 60 * 60 * 1000)
    return () => clearInterval(intervalo)
  }, [])
}

// los mensajes de Contacto tampoco tenían límite, antes solo se borraban si
// yo le daba clic a "Eliminar" a mano. mismo criterio que las notificaciones:
// una vez leídos y pasado este tiempo se borran solos, los que nadie abrió
// se quedan sin importar la antigüedad
export const DIAS_RETENCION_MENSAJE_LEIDO = 30

// igual que comprobanteVencido pero para un mensaje de contacto: tiene que
// estar leído y ya pasado el tiempo de espera desde que llegó
function mensajeVencido(mensaje) {
  if (!mensaje.leido) return false
  const creadoMs = mensaje.creado?.toMillis?.()
  if (!creadoMs) return false
  const diasPasados = (Date.now() - creadoMs) / (1000 * 60 * 60 * 24)
  return diasPasados > DIAS_RETENCION_MENSAJE_LEIDO
}

// se usa donde ya haya cargada la lista completa de mensajes
// (context/AdminMensajesContext.jsx): revisa mensajes vencidos al entrar y
// cada hora mientras la pestaña siga abierta
export function useLimpiarMensajesViejos(mensajes) {
  const mensajesRef = useRef(mensajes)
  mensajesRef.current = mensajes

  useEffect(() => {
    const revisar = () => {
      mensajesRef.current.filter(mensajeVencido).forEach((m) => {
        deleteDoc(doc(db, 'mensajes', m.id)).catch((err) => console.error('Error al limpiar mensaje viejo:', err))
      })
    }
    revisar()
    const intervalo = setInterval(revisar, 60 * 60 * 1000)
    return () => clearInterval(intervalo)
  }, [])
}
