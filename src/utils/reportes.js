const NOMBRE_EMPRESA = 'Sequeira Chavarría Tours'

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const ESTADO_LABEL = {
  pagado: 'Confirmada',
  pendiente: 'Pendiente de pago',
  comprobante_pendiente: 'Comprobante en revisión',
  cancelada: 'Cancelada',
}

// plata que realmente queda de una reserva: el total si sigue pagada, o lo
// que se retuvo si se pagó y después se canceló sin reembolso completo (ver
// utils/cancelacion.js). si nunca se aprobó el pago, no cuenta nada.
// también la usa AdminDashboard.jsx para no duplicar el criterio.
export function montoRealDeReserva(reserva) {
  if (reserva.estado === 'pagado') return Number(reserva.total || 0)
  if (reserva.estado === 'cancelada' && reserva.estadoAntesDeCancelar === 'pagado') {
    return Number(reserva.montoRetenido || 0)
  }
  return 0
}

// convierte "2026-07" (lo que entrega un <input type="month">) en algo
// legible como "Julio 2026" para mostrar en el PDF
export function formatMes(mesAno) {
  if (!mesAno) return 'Todos los meses'
  const [anio, mes] = mesAno.split('-')
  return `${MESES[Number(mes) - 1] || mes} ${anio}`
}

// deja solo las reservas del mes y del tour elegidos en el formulario de
// filtros, usando la FECHA DEL TOUR — la usa el reporte de estadísticas,
// porque ahí lo que importa es qué tours salieron ese mes
export function filtrarPorMesYTour(reservas, { mesAno, tipoTour }) {
  return reservas.filter((r) => {
    if (mesAno && !r.fecha?.startsWith(mesAno)) return false
    if (tipoTour && tipoTour !== 'Todos los tours' && r.tourNombre !== tipoTour) return false
    return true
  })
}

// "AAAA-MM" de cuándo se hizo la reserva (campo "creado"), no de la fecha
// del tour — mismo criterio que usa AdminDashboard.jsx para "Ingresos del Mes"
function mesDeCreacion(reserva) {
  const fecha = reserva.creado?.toDate ? reserva.creado.toDate() : null
  if (!fecha) return null
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`
}

// igual que filtrarPorMesYTour, pero por cuándo se RESERVÓ en vez de la
// fecha del tour — la usa el reporte financiero, porque un ingreso es de
// cuando entró la plata, sin importar para cuándo haya quedado el tour
function filtrarPorMesDeCreacionYTour(reservas, { mesAno, tipoTour }) {
  return reservas.filter((r) => {
    if (mesAno && mesDeCreacion(r) !== mesAno) return false
    if (tipoTour && tipoTour !== 'Todos los tours' && r.tourNombre !== tipoTour) return false
    return true
  })
}

const TEAL = [15, 118, 110]
const TEAL_CLARO = [219, 238, 235]
const GRIS_CLARO = [235, 235, 235]

// arma el encabezado que comparten los dos tipos de reporte. jsPDF y
// jspdf-autotable se cargan dinámicamente (import() adentro de las
// funciones que las usan) para no meter esas ~200KB en el bundle principal
// de gente que nunca entra a Reportes.
function encabezado(doc, titulo, filtrosTexto) {
  doc.setFillColor(...TEAL)
  doc.rect(0, 0, 210, 32, 'F')
  doc.setTextColor(255)
  doc.setFontSize(16)
  doc.text(NOMBRE_EMPRESA, 14, 14)
  doc.setFontSize(11)
  doc.text(titulo, 14, 23)
  doc.setFontSize(8)
  doc.setTextColor(230)
  doc.text(filtrosTexto, 14, 29)

  doc.setFontSize(8)
  doc.setTextColor(150)
  doc.text(`Generado el ${new Date().toLocaleDateString('es-CR')}`, 196, 40, { align: 'right' })
  doc.setTextColor(0)
}

// título de sección, con una rayita de color abajo — para separar bloques
// del reporte sin que quede todo el texto pegado
function tituloSeccion(doc, texto, y) {
  doc.setFontSize(11)
  doc.setTextColor(20)
  doc.text(texto, 14, y)
  doc.setDrawColor(...TEAL)
  doc.setLineWidth(0.5)
  doc.line(14, y + 2, 196, y + 2)
  return y + 9
}

// tarjetas con los números grandes (ingresos totales, reservas, etc.),
// repartidas en una sola fila — el mismo tipo de resumen visual que ya
// tiene el dashboard, para que de un vistazo se entienda el reporte sin
// tener que leer las tablas
function dibujarTarjetas(doc, y, tarjetas) {
  const anchoTotal = 182
  const espacio = 5
  const ancho = (anchoTotal - espacio * (tarjetas.length - 1)) / tarjetas.length
  const alto = 22

  tarjetas.forEach((t, i) => {
    const x = 14 + i * (ancho + espacio)
    doc.setFillColor(...TEAL_CLARO)
    doc.roundedRect(x, y, ancho, alto, 2, 2, 'F')
    doc.setFontSize(7.5)
    doc.setTextColor(60, 100, 95)
    doc.text(t.label, x + 4, y + 8, { maxWidth: ancho - 8 })
    doc.setFontSize(14)
    doc.setTextColor(15, 60, 55)
    doc.text(String(t.valor), x + 4, y + 18)
  })

  return y + alto + 10
}

// barras horizontales simples (nombre + barra proporcional + valor) — el
// "gráfico" del reporte. jsPDF no trae un motor de gráficos, así que las
// dibujo a mano con rectángulos, que para una lista de "tour -> monto" o
// "tour -> reservas" alcanza y sobra
function dibujarBarras(doc, startY, datos, { formatoValor = (v) => String(v) } = {}) {
  if (datos.length === 0) {
    doc.setFontSize(9)
    doc.setTextColor(120)
    doc.text('No hay datos para este período.', 14, startY)
    return startY + 8
  }

  const xTexto = 14
  const xBarra = 62
  const anchoMax = 108
  const alturaBarra = 5.5
  const paso = 10
  const maxValor = Math.max(1, ...datos.map(([, v]) => v))

  let y = startY
  datos.forEach(([nombre, valor]) => {
    doc.setFontSize(8.5)
    doc.setTextColor(40)
    doc.text(nombre, xTexto, y + alturaBarra - 1, { maxWidth: xBarra - xTexto - 3 })

    doc.setFillColor(...GRIS_CLARO)
    doc.rect(xBarra, y, anchoMax, alturaBarra, 'F')

    const ancho = Math.max(1.5, (valor / maxValor) * anchoMax)
    doc.setFillColor(...TEAL)
    doc.rect(xBarra, y, ancho, alturaBarra, 'F')

    doc.setTextColor(40)
    doc.text(formatoValor(valor), xBarra + anchoMax + 4, y + alturaBarra - 1)

    y += paso
  })

  return y + 4
}

// arma y descarga el PDF del reporte financiero: cuánto se ganó en el mes
// elegido, desglosado por tour y por método de pago, más el detalle de cada
// reserva que entra en el filtro
export async function generarReporteFinanciero({ reservas, mesAno, tipoTour, metodoPago }) {
  const { default: jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')

  const filtradas = filtrarPorMesDeCreacionYTour(reservas, { mesAno, tipoTour }).filter((r) => {
    if (!metodoPago || metodoPago === 'Todos los métodos') return true
    return (r.metodoPago || '').toLowerCase() === metodoPago.toLowerCase()
  })

  const conIngreso = filtradas.filter((r) => montoRealDeReserva(r) > 0)
  const totalIngresos = conIngreso.reduce((sum, r) => sum + montoRealDeReserva(r), 0)

  const porTour = new Map()
  const porMetodo = new Map()
  conIngreso.forEach((r) => {
    const tour = r.tourNombre || 'Otro'
    porTour.set(tour, (porTour.get(tour) || 0) + montoRealDeReserva(r))
    const metodo = r.metodoPago || 'Sin especificar'
    porMetodo.set(metodo, (porMetodo.get(metodo) || 0) + montoRealDeReserva(r))
  })

  const ticketPromedio = conIngreso.length > 0 ? totalIngresos / conIngreso.length : 0

  const doc = new jsPDF()
  encabezado(
    doc,
    'Reporte Financiero',
    `Reservas hechas en: ${formatMes(mesAno)}   ·   Tour: ${tipoTour || 'Todos los tours'}   ·   Método: ${metodoPago || 'Todos los métodos'}`
  )

  let y = dibujarTarjetas(doc, 48, [
    { label: 'Ingresos totales', valor: `$${totalIngresos.toFixed(2)}` },
    { label: 'Reservas con ingreso', valor: `${conIngreso.length} de ${filtradas.length}` },
    { label: 'Ticket promedio', valor: `$${ticketPromedio.toFixed(2)}` },
  ])

  y = tituloSeccion(doc, 'Ingresos por Tour', y)
  y = dibujarBarras(
    doc,
    y,
    [...porTour.entries()].sort((a, b) => b[1] - a[1]),
    { formatoValor: (v) => `$${v.toFixed(2)}` }
  )

  y = tituloSeccion(doc, 'Ingresos por Método de Pago', y + 4)
  y = dibujarBarras(
    doc,
    y,
    [...porMetodo.entries()].sort((a, b) => b[1] - a[1]),
    { formatoValor: (v) => `$${v.toFixed(2)}` }
  )

  tituloSeccion(doc, 'Detalle de Reservas', y + 4)
  autoTable(doc, {
    startY: y + 10,
    head: [['Fecha', 'Cliente', 'Tour', 'Método', 'Estado', 'Monto']],
    body: [...filtradas]
      .sort((a, b) => (a.fecha > b.fecha ? 1 : a.fecha < b.fecha ? -1 : 0))
      .map((r) => [
        r.fecha || '—',
        r.nombre || '—',
        r.tourNombre || '—',
        r.metodoPago || '—',
        ESTADO_LABEL[r.estado] || r.estado || '—',
        `$${montoRealDeReserva(r).toFixed(2)}`,
      ]),
    theme: 'striped',
    headStyles: { fillColor: TEAL },
    styles: { fontSize: 8 },
    margin: { left: 14, right: 14 },
  })

  doc.save(`reporte-financiero-${mesAno || 'todos'}.pdf`)
}

// arma y descarga el PDF de estadísticas: cuántas reservas y personas hubo
// en el mes, cuál tour fue el más popular, y un ranking completo por tour
export async function generarReporteEstadisticas({ reservas, mesAno, tipoTour }) {
  const { default: jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')

  // para "participación" cuento todo lo que no se canceló — incluye
  // pendientes y en revisión, porque igual representan demanda real
  const filtradas = filtrarPorMesYTour(reservas, { mesAno, tipoTour }).filter((r) => r.estado !== 'cancelada')

  const totalReservas = filtradas.length
  const totalPersonas = filtradas.reduce((sum, r) => sum + Number(r.personas || 0), 0)
  const promedioPersonas = totalReservas > 0 ? totalPersonas / totalReservas : 0

  const porTour = new Map()
  filtradas.forEach((r) => {
    const tour = r.tourNombre || 'Otro'
    const actual = porTour.get(tour) || { reservas: 0, personas: 0 }
    actual.reservas += 1
    actual.personas += Number(r.personas || 0)
    porTour.set(tour, actual)
  })
  const ranking = [...porTour.entries()].sort((a, b) => b[1].reservas - a[1].reservas)

  const doc = new jsPDF()
  encabezado(
    doc,
    'Estadísticas de Tours',
    `Período: ${formatMes(mesAno)}   ·   Tour: ${tipoTour || 'Todos los tours'}`
  )

  let y = dibujarTarjetas(doc, 48, [
    { label: 'Reservas totales', valor: totalReservas },
    { label: 'Personas totales', valor: totalPersonas },
    { label: 'Promedio pers. / reserva', valor: promedioPersonas.toFixed(1) },
  ])

  if (ranking.length > 0) {
    doc.setFontSize(9.5)
    doc.setTextColor(40)
    doc.text(`Tour más popular: ${ranking[0][0]} (${ranking[0][1].reservas} reservas)`, 14, y)
    y += 8
  }

  y = tituloSeccion(doc, 'Reservas por Tour', y)
  y = dibujarBarras(
    doc,
    y,
    ranking.map(([tour, d]) => [tour, d.reservas]),
    { formatoValor: (v) => `${v} reservas` }
  )

  tituloSeccion(doc, 'Detalle por Tour', y + 4)
  autoTable(doc, {
    startY: y + 10,
    head: [['Tour', 'Reservas', 'Personas', 'Promedio pers. / reserva']],
    body: ranking.map(([tour, d]) => [tour, d.reservas, d.personas, (d.personas / d.reservas).toFixed(1)]),
    theme: 'striped',
    headStyles: { fillColor: TEAL },
    margin: { left: 14, right: 14 },
  })

  doc.save(`estadisticas-tours-${mesAno || 'todos'}.pdf`)
}
