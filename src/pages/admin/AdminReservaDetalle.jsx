import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAdminReservas } from '../../context/AdminReservasContext.jsx'
import { ESTADO_INFO } from '../../data/adminReservas.js'
import { IconArrowLeft, IconCheckCircle, IconClose, IconDocument, IconExpand } from '../../components/admin/AdminIcons.jsx'
import ConfirmModal from '../../components/common/ConfirmModal.jsx'
import { DIAS_RETENCION_COMPROBANTE } from '../../utils/limpieza.js'
import './AdminReservaDetalle.css'

// pantalla de detalle de una reserva puntual: todos sus datos, el
// comprobante, y los botones para aprobar/rechazar el pago o cancelarla
export default function AdminReservaDetalle() {
  const { id } = useParams()
  const { getReserva, actualizarEstado, marcarReembolsoProcesado } = useAdminReservas()
  const navigate = useNavigate()
  const reserva = getReserva(id)
  const [zoom, setZoom] = useState(false)
  const [confirmAccion, setConfirmAccion] = useState(null) // 'cancelar' | 'rechazar' | null
  const [guardandoReembolso, setGuardandoReembolso] = useState(false)

  if (!reserva) {
    return (
      <div className="admin-reserva-detalle">
        <Link to="/admin/reservas" className="admin-back-link">
          <IconArrowLeft /> Volver
        </Link>
        <div className="admin-card admin-empty">No encontramos esta reserva. Puede que ya haya sido eliminada.</div>
      </div>
    )
  }

  const estado = ESTADO_INFO[reserva.estado] || { label: reserva.estado?.toUpperCase() || '—', className: 'is-pendiente' }
  // ojo: "pendiente" a secas significa que el cliente TODAVÍA no subió el
  // comprobante — no hay nada que aprobar o rechazar todavía, así que esos
  // botones solo se habilitan cuando ya está en "comprobante_pendiente"
  // (comprobante subido, esperando que el admin lo revise). esto evita que
  // alguien apruebe o rechace un pago por accidente sin haber visto ningún
  // comprobante real
  const tieneComprobantePendienteDeRevision = reserva.estado === 'comprobante_pendiente'

  const cambiarEstado = (nuevoEstado, opts) => {
    actualizarEstado(reserva.id, nuevoEstado, opts)
    if (nuevoEstado === 'cancelada') {
      navigate('/admin/reservas')
    }
  }

  const confirmarAccion = () => {
    cambiarEstado('cancelada', confirmAccion === 'rechazar' ? { motivo: 'pago_rechazado' } : undefined)
    setConfirmAccion(null)
  }

  const confirmarReembolsoProcesado = async () => {
    setGuardandoReembolso(true)
    try {
      await marcarReembolsoProcesado(reserva.id)
    } catch (err) {
      console.error('Error al marcar el reembolso como procesado:', err)
    } finally {
      setGuardandoReembolso(false)
    }
  }

  return (
    <div className="admin-reserva-detalle">
      <Link to="/admin/reservas" className="admin-back-link">
        <IconArrowLeft /> Volver
      </Link>

      <div className="admin-detalle__title">
        <h1>Detalle de la Reserva #{reserva.id}</h1>
        <span className={`admin-badge ${estado.className}`}>{estado.label}</span>
      </div>

      <div className="admin-detalle__grid">
        <div className="admin-detalle__main">
          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Datos del Cliente</h3>
            </div>
            <div className="admin-detalle__fields admin-detalle__fields--2">
              <Campo label="Nombre" valor={reserva.nombre} />
              <Campo label="Cédula / Dimex" valor={reserva.cedula || '—'} />
              <Campo label="Correo Electrónico" valor={reserva.correo} />
              <Campo label="Teléfono" valor={reserva.telefono} />
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Detalles del Tour</h3>
            </div>
            <div className="admin-detalle__fields admin-detalle__fields--4">
              <Campo label="Tour" valor={reserva.tourNombre} />
              <Campo label="Fecha" valor={reserva.fecha} />
              <Campo label="Hora" valor={reserva.horario} />
              <Campo label="Personas" valor={reserva.personas} />
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Detalles de Pago</h3>
            </div>
            <div className="admin-detalle__fields admin-detalle__fields--2">
              <Campo label="Método" valor={reserva.metodoPago} />
              <Campo label="Monto Total" valor={`$${Number(reserva.total || 0).toFixed(2)}`} destacado />
            </div>
          </section>

          {reserva.estado === 'cancelada' && (
            <section className="admin-card">
              <div className="admin-card__head">
                <h3>Cancelación</h3>
              </div>
              {reserva.motivoCancelacion === 'pago_no_realizado' ? (
                <div className="admin-detalle__cancelacion is-fuera">
                  <strong>Cancelada automáticamente por falta de pago</strong>
                  <p>No se recibió comprobante dentro de las 24 horas del plazo. No corresponde reembolso porque no se realizó ningún pago.</p>
                </div>
              ) : reserva.motivoCancelacion === 'pago_rechazado' ? (
                <div className="admin-detalle__cancelacion is-fuera">
                  <strong>Pago rechazado</strong>
                  <p>El comprobante enviado no fue validado. No corresponde reembolso porque no se confirmó ningún pago real.</p>
                </div>
              ) : reserva.estadoAntesDeCancelar === 'pendiente' ? (
                <div className="admin-detalle__cancelacion is-fuera">
                  <strong>Cancelada sin pago confirmado</strong>
                  <p>Se canceló antes de que se aprobara ningún pago, así que no hay nada que reembolsar.</p>
                </div>
              ) : (
                reserva.anticipacionCancelacionHoras != null && (
                  <>
                    {reserva.estadoAntesDeCancelar === 'comprobante_pendiente' && (
                      <div className="admin-detalle__cancelacion is-alerta">
                        <strong>Verificá el pago antes de reembolsar</strong>
                        <p>
                          El cliente había subido un comprobante que nunca se llegó a revisar. Confirmá con el comprobante
                          (a la derecha) que la transferencia sea real antes de aplicar el reembolso calculado abajo.
                        </p>
                      </div>
                    )}
                    <div className={`admin-detalle__cancelacion ${claseSegunReembolso(reserva.reembolsoPorcentaje)}`}>
                      <strong>{textoAnticipacion(reserva.anticipacionCancelacionHoras)}</strong>
                      <p>{textoReembolso(reserva.reembolsoPorcentaje, reserva.total)}</p>
                    </div>

                    {reserva.reembolsoPorcentaje > 0 && (
                      <div className="admin-detalle__reembolso-estado">
                        {reserva.reembolsoProcesado ? (
                          <span className="admin-badge is-confirmado">
                            <IconCheckCircle /> Reembolso ya devuelto
                          </span>
                        ) : (
                          <>
                            <span className="admin-badge is-pendiente">Reembolso pendiente de devolver</span>
                            <button
                              type="button"
                              className="btn-admin btn-admin--outline btn-admin--sm"
                              disabled={guardandoReembolso}
                              onClick={confirmarReembolsoProcesado}
                            >
                              {guardandoReembolso ? 'Guardando…' : 'Marcar como ya devuelto'}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </>
                )
              )}
            </section>
          )}
        </div>

        <aside className="admin-card admin-detalle__comprobante">
          <div className="admin-card__head">
            <h3>Comprobante</h3>
          </div>
          <div className="admin-detalle__comprobante-box">
            {reserva.comprobanteUrl ? (
              <button
                type="button"
                className="admin-detalle__comprobante-zoom"
                onClick={() => setZoom(true)}
                aria-label="Ampliar comprobante"
              >
                <img src={reserva.comprobanteUrl} alt="Comprobante de transferencia" className="admin-detalle__comprobante-img" />
                <span className="admin-detalle__comprobante-zoom-hint">
                  <IconExpand /> Ampliar
                </span>
              </button>
            ) : reserva.comprobanteLimpiadoEn ? (
              <>
                <IconDocument />
                <p>El comprobante se eliminó automáticamente porque esta reserva ya fue resuelta hace más de {DIAS_RETENCION_COMPROBANTE} días.</p>
              </>
            ) : (
              <>
                <IconDocument />
                <p>
                  {reserva.comprobanteNombre
                    ? `Subió un archivo (${reserva.comprobanteNombre}) que no se puede previsualizar acá — pedile que te lo reenvíe.`
                    : 'El cliente aún no ha subido un comprobante'}
                </p>
              </>
            )}
            {reserva.referenciaTransferencia && (
              <p className="admin-detalle__comprobante-ref">Referencia: {reserva.referenciaTransferencia}</p>
            )}
          </div>
        </aside>
      </div>

      <div className="admin-detalle__actions">
        <button
          type="button"
          className="btn-admin btn-admin--danger-outline"
          disabled={reserva.estado === 'cancelada'}
          onClick={() => setConfirmAccion('cancelar')}
        >
          Cancelar Reserva
        </button>
        <button
          type="button"
          className="btn-admin btn-admin--danger"
          disabled={!tieneComprobantePendienteDeRevision}
          title={reserva.estado === 'pendiente' ? 'El cliente todavía no sube ningún comprobante' : undefined}
          onClick={() => setConfirmAccion('rechazar')}
        >
          Rechazar Pago
        </button>
        <button
          type="button"
          className="btn-admin btn-admin--primary"
          disabled={!tieneComprobantePendienteDeRevision}
          title={reserva.estado === 'pendiente' ? 'El cliente todavía no sube ningún comprobante' : undefined}
          onClick={() => cambiarEstado('pagado')}
        >
          Aprobar Pago
        </button>
      </div>
      {reserva.estado === 'pendiente' && (
        <p className="admin-detalle__hint-pago">
          Todavía no se puede aprobar ni rechazar: el cliente aún no sube el comprobante de pago.
        </p>
      )}

      {zoom && reserva.comprobanteUrl && (
        <div className="admin-comprobante-lightbox" onClick={() => setZoom(false)}>
          <button type="button" className="admin-comprobante-lightbox__cerrar" aria-label="Cerrar" onClick={() => setZoom(false)}>
            <IconClose />
          </button>
          <img src={reserva.comprobanteUrl} alt="Comprobante de transferencia" onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmAccion)}
        title={confirmAccion === 'rechazar' ? 'Rechazar pago' : 'Cancelar reserva'}
        message={
          confirmAccion === 'rechazar'
            ? 'El comprobante enviado no se va a validar y no corresponde ningún reembolso. ¿Confirmás que querés rechazar este pago?'
            : '¿Seguro que querés cancelar esta reserva? Si ya estaba pagada, se calcula el reembolso según la política (72h completo, 48-72h mitad, menos de 48h nada) y se le avisa al cliente.'
        }
        confirmLabel={confirmAccion === 'rechazar' ? 'Sí, rechazar' : 'Sí, cancelar'}
        cancelLabel="No, volver"
        onConfirm={confirmarAccion}
        onCancel={() => setConfirmAccion(null)}
      />
    </div>
  )
}

// una fila de "etiqueta + valor", para no repetir el mismo HTML en cada dato
function Campo({ label, valor, destacado }) {
  return (
    <div className="admin-detalle__field">
      <span className="admin-detalle__field-label">{label}</span>
      <strong className={destacado ? 'admin-detalle__field-value--destacado' : ''}>{valor}</strong>
    </div>
  )
}

// arma el texto de "canceló con X horas de anticipación" para el detalle
function textoAnticipacion(horas) {
  if (horas < 0) return `Canceló ${Math.abs(horas)} horas después de la fecha del tour.`
  return `Canceló con ${horas} horas de anticipación.`
}

// elige el color del banner de cancelación según el % de reembolso
function claseSegunReembolso(porcentaje) {
  if (porcentaje === 100) return 'is-ok'
  if (porcentaje === 50) return 'is-parcial'
  return 'is-fuera'
}

// arma el texto que explica cuánto (o si nada) corresponde reembolsar
function textoReembolso(porcentaje, total) {
  const monto = Number(total || 0) * ((porcentaje || 0) / 100)
  if (porcentaje === 100) return `Cumple la política de 72 horas: corresponde reembolso completo de $${monto.toFixed(2)}.`
  if (porcentaje === 50) return `Canceló entre 48 y 72 horas antes del tour: corresponde reembolso del 50% ($${monto.toFixed(2)}).`
  return 'Canceló con menos de 48 horas de anticipación: no corresponde reembolso.'
}
