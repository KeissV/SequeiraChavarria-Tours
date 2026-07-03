// guarda el progreso de la reserva (tour, fecha, horario, personas, datos
// del cliente) mientras la persona va pasando de Detalle del Tour → Reservar
// → Pago, para que el botón "atrás" no le borre lo que ya había llenado.
// vive en sessionStorage (se pierde solo al cerrar la pestaña)
//
// en vez de confiar solo en borrar la clave al volver a Inicio (que puede
// fallar en silencio en algunos navegadores/extensiones), también guardo la
// hora de la última visita a Inicio: cualquier borrador guardado ANTES de
// esa marca se considera viejo y se ignora al leerlo, así se haya borrado
// bien o no
const CLAVE = 'sgt-reserva-borrador'
const CLAVE_INICIO = 'sgt-ultimo-inicio'

function ahora() {
  return Date.now()
}

// lee cuándo fue la última vez que la persona pasó por Inicio o el catálogo
function ultimaVisitaInicio() {
  try {
    return Number(sessionStorage.getItem(CLAVE_INICIO) || 0)
  } catch {
    return 0
  }
}

// deja anotada la hora actual como "la última vez que pasó por Inicio", para
// que cualquier borrador anterior a esa hora se considere viejo
export function marcarVisitaInicio() {
  try {
    sessionStorage.setItem(CLAVE_INICIO, String(ahora()))
  } catch {
    // si sessionStorage no está disponible no hay mucho que hacer acá
  }
}

export function leerBorrador() {
  try {
    const crudo = sessionStorage.getItem(CLAVE)
    if (!crudo) return null
    const datos = JSON.parse(crudo)
    // si se guardó antes de la última pasada por Inicio, es de una reserva
    // vieja: lo ignoro aunque siga físicamente ahí en el storage
    if (!datos.guardadoEn || datos.guardadoEn < ultimaVisitaInicio()) return null
    return datos
  } catch {
    return null
  }
}

// mezcla los datos nuevos con lo que ya había guardado y lo vuelve a guardar,
// para no perder lo que se llenó en pasos anteriores
export function guardarBorrador(parcial) {
  try {
    const actual = leerBorrador() || {}
    sessionStorage.setItem(CLAVE, JSON.stringify({ ...actual, ...parcial, guardadoEn: ahora() }))
  } catch {
    // si sessionStorage no está disponible (modo privado, etc.) sigo sin
    // guardar nada — la reserva igual funciona, solo que no sobrevive al "atrás"
  }
}

// borra el borrador guardado — se llama cuando el cliente termina de pagar,
// o cuando vuelve a Inicio y hay que empezar de cero
export function limpiarBorrador() {
  marcarVisitaInicio()
  try {
    sessionStorage.removeItem(CLAVE)
  } catch {
    // no pasa nada si esto falla, marcarVisitaInicio() ya dejó cualquier
    // borrador viejo invalidado para la próxima lectura
  }
}
