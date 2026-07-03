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
function formatMes(mesAno) {
  if (!mesAno) return 'Todos los meses'
  const [anio, mes] = mesAno.split('-')
  return `${MESES[Number(mes) - 1] || mes} ${anio}`
}

// deja solo las reservas del mes y del tour elegidos en el formulario de
// filtros — la usan los dos reportes, así no repito la misma lógica dos veces
function filtrarPorMesYTour(reservas, { mesAno, tipoTour }) {
  return reservas.filter((r) => {
    if (mesAno && !r.fecha?.startsWith(mesAno)) return false
    if (tipoTour && tipoTour !== 'Todos los tours' && r.tourNombre !== tipoTour) return false
    return true
  })
}

// arma el encabezado que comparten los dos tipos de reporte. jsPDF y
// jspdf-autotable se cargan dinámicamente (import() adentro de las
// funciones que las usan) para no meter esas ~200KB en el bundle principal
// de gente que nunca entra a Reportes.
function encabezado(doc, titulo, filtrosTexto) {
  doc.setFontSize(16)
  doc.text(NOMBRE_EMPRESA, 14, 18)
  doc.setFontSize(12)
  doc.setTextColor(80)
  doc.text(titulo, 14, 26)
  doc.setFontSize(9)
  doc.setTextColor(120)
  doc.text(filtrosTexto, 14, 33)
  doc.text(`Generado el ${new Date().toLocaleDateString('es-CR')}`, 14, 38)
  doc.setTextColor(0)
}

// arma y descarga el PDF del reporte financiero: cuánto se ganó en el mes
// elegido, desglosado por tour y por método de pago, más el detalle de cada
// reserva que entra en el filtro
export async function generarReporteFinanciero({ reservas, mesAno, tipoTour, metodoPago }) {
  const { default: jsPDF } = await import('jspdf')
  const { default: autoTable } = await import('jspdf-autotable')

  const filtradas = filtrarPorMesYTour(reservas, { mesAno, tipoTour }).filter((r) => {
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

  const doc = new jsPDF()
  encabezado(
    doc,
    'Reporte Financiero',
    `Período: ${formatMes(mesAno)}   ·   Tour: ${tipoTour || 'Todos los tours'}   ·   Método: ${metodoPago || 'Todos los métodos'}`
  )

  doc.setFontSize(11)
  doc.setTextColor(0)
  doc.text(`Ingresos totales: $${totalIngresos.toFixed(2)}`, 14, 48)
  doc.text(`Reservas con ingreso: ${conIngreso.length} de ${filtradas.length} en el período`, 14, 54)

  autoTable(doc, {
    startY: 60,
    head: [['Tour', 'Ingresos']],
    body: [...porTour.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([tour, monto]) => [tour, `$${monto.toFixed(2)}`]),
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110] },
    margin: { left: 14, right: 14 },
  })

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 10,
    head: [['Método de pago', 'Ingresos']],
    body: [...porMetodo.entries()].map(([metodo, monto]) => [metodo, `$${monto.toFixed(2)}`]),
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110] },
    margin: { left: 14, right: 14 },
  })

  autoTable(doc, {
    startY: doc.lastAutoTable.finalY + 10,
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
    headStyles: { fillColor: [15, 118, 110] },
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

  doc.setFontSize(11)
  doc.setTextColor(0)
  doc.text(`Reservas totales: ${totalReservas}`, 14, 48)
  doc.text(`Personas totales: ${totalPersonas}`, 14, 54)
  doc.text(`Promedio de personas por reserva: ${promedioPersonas.toFixed(1)}`, 14, 60)
  if (ranking.length > 0) {
    doc.text(`Tour más popular: ${ranking[0][0]} (${ranking[0][1].reservas} reservas)`, 14, 66)
  }

  autoTable(doc, {
    startY: 74,
    head: [['Tour', 'Reservas', 'Personas', 'Promedio pers. / reserva']],
    body: ranking.map(([tour, d]) => [tour, d.reservas, d.personas, (d.personas / d.reservas).toFixed(1)]),
    theme: 'striped',
    headStyles: { fillColor: [15, 118, 110] },
    margin: { left: 14, right: 14 },
  })

  doc.save(`estadisticas-tours-${mesAno || 'todos'}.pdf`)
}
