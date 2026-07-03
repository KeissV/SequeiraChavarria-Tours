// Guarda el progreso de la reserva (tour, fecha, horario, personas, datos
// del cliente) mientras la persona navega entre Detalle del Tour → Reservar
// → Pago, para que "atrás" no borre lo que ya había llenado. Vive en
// sessionStorage (se pierde solo al cerrar la pestaña).
//
// En vez de depender únicamente de borrar la clave al volver al inicio (que
// puede fallar en silencio en algunos navegadores/extensiones), también se
// guarda la marca de tiempo de la última visita a Inicio: cualquier
// borrador guardado ANTES de esa marca se considera viejo y se ignora al
// leerlo, aunque el borrado en sí no se haya completado.
const CLAVE = 'sgt-reserva-borrador'
const CLAVE_INICIO = 'sgt-ultimo-inicio'

function ahora() {
  return Date.now()
}

function ultimaVisitaInicio() {
  try {
    return Number(sessionStorage.getItem(CLAVE_INICIO) || 0)
  } catch {
    return 0
  }
}

export function marcarVisitaInicio() {
  try {
    sessionStorage.setItem(CLAVE_INICIO, String(ahora()))
  } catch {
    // Nada que hacer si sessionStorage no está disponible.
  }
}

export function leerBorrador() {
  try {
    const crudo = sessionStorage.getItem(CLAVE)
    if (!crudo) return null
    const datos = JSON.parse(crudo)
    // Si se guardó antes de la última vez que pasó por Inicio, es de una
    // reserva anterior: se ignora aunque siga físicamente en el storage.
    if (!datos.guardadoEn || datos.guardadoEn < ultimaVisitaInicio()) return null
    return datos
  } catch {
    return null
  }
}

export function guardarBorrador(parcial) {
  try {
    const actual = leerBorrador() || {}
    sessionStorage.setItem(CLAVE, JSON.stringify({ ...actual, ...parcial, guardadoEn: ahora() }))
  } catch {
    // Si sessionStorage no está disponible (modo privado, etc.), seguimos
    // sin persistir: la reserva igual funciona, solo no sobrevive al "atrás".
  }
}

export function limpiarBorrador() {
  marcarVisitaInicio()
  try {
    sessionStorage.removeItem(CLAVE)
  } catch {
    // No pasa nada si esto falla: marcarVisitaInicio() ya invalidó
    // cualquier borrador viejo la próxima vez que se lea.
  }
}
