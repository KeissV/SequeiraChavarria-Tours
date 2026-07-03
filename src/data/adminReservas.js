// estados posibles de una reserva (colección "reservas" de Firestore),
// mismos valores que uso en pages/MisReservas.jsx del lado del cliente
export const ESTADO_INFO = {
  pagado: { label: 'CONFIRMADA', className: 'is-confirmado' },
  pendiente: { label: 'PENDIENTE DE PAGO', className: 'is-pendiente' },
  comprobante_pendiente: { label: 'COMPROBANTE EN REVISIÓN', className: 'is-pendiente' },
  cancelada: { label: 'CANCELADA', className: 'is-cancelada' },
}
