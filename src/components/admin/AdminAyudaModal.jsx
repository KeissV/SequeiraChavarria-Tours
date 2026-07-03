import { IconClose } from './AdminIcons.jsx'
import './AdminAyudaModal.css'

// guía rápida del panel: reemplaza el botón viejo de "Ayuda" que solo abría
// un mailto a mi propio correo (no servía de mucho). junta acá las reglas
// de negocio que no se ven a simple vista solo mirando la pantalla
export default function AdminAyudaModal({ open, onCerrar }) {
  if (!open) return null

  return (
    <div className="admin-ayuda__overlay" onClick={onCerrar}>
      <div className="admin-ayuda__card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="admin-ayuda__head">
          <h2>Guía Rápida del Panel</h2>
          <button type="button" className="admin-ayuda__cerrar" onClick={onCerrar} aria-label="Cerrar">
            <IconClose />
          </button>
        </div>

        <div className="admin-ayuda__body">
          <section className="admin-ayuda__seccion">
            <h3>Estados de una reserva</h3>
            <dl>
              <dt>Pendiente de pago</dt>
              <dd>El cliente reservó y eligió "Pagar más tarde". Si no sube el comprobante dentro de 24 horas, la reserva se cancela sola.</dd>
              <dt>Comprobante en revisión</dt>
              <dd>Ya subió su comprobante de transferencia/SINPE. Hay que entrar al detalle y darle "Aprobar Pago" o "Rechazar Pago".</dd>
              <dt>Confirmada</dt>
              <dd>El pago fue aprobado. La reserva ya cuenta como ingreso real.</dd>
              <dt>Cancelada</dt>
              <dd>Por el cliente, por vos desde el detalle, o automáticamente por falta de pago.</dd>
            </dl>
          </section>

          <section className="admin-ayuda__seccion">
            <h3>Política de reembolso</h3>
            <p>Solo aplica cuando se cancela una reserva que ya estaba pagada:</p>
            <ul>
              <li><strong>72 horas o más</strong> antes del tour: reembolso completo (100%).</li>
              <li><strong>Entre 48 y 72 horas</strong> antes: reembolso del 50%.</li>
              <li><strong>Menos de 48 horas</strong>: no aplica reembolso.</li>
            </ul>
            <p>
              "Rechazar Pago" es distinto de "Cancelar Reserva": rechazar significa que el comprobante no es válido, así
              que nunca corresponde reembolso ahí, sin importar el tiempo.
            </p>
          </section>

          <section className="admin-ayuda__seccion">
            <h3>Cupos y lanchas</h3>
            <ul>
              <li>Cada lancha activa tiene capacidad para 15 personas.</li>
              <li>Un mismo tour puede usar más de una lancha si la primera se llena.</li>
              <li>Un tour distinto no puede salir ese día si ya no quedan lanchas activas libres.</li>
              <li>La hora de salida queda fija con el primer grupo que reserva ese tour ese día — la lancha no se devuelve por más gente a otra hora.</li>
              <li>Si una lancha se daña, apagala desde "Lanchas" en Gestión de Tours: el cupo del día baja solo, sin tocar nada más.</li>
            </ul>
          </section>

          <section className="admin-ayuda__seccion">
            <h3>Limpieza automática de datos</h3>
            <p>Para que la base de datos no crezca sin control, el sistema borra solo lo siguiente (nunca la reserva en sí ni su historial):</p>
            <ul>
              <li>La <strong>imagen</strong> del comprobante de pago, 90 días después del tour (si la reserva ya quedó resuelta).</li>
              <li>Notificaciones ya <strong>leídas</strong>, después de 60 días.</li>
              <li>Mensajes de contacto ya <strong>leídos</strong>, después de 30 días.</li>
            </ul>
            <p>Nada sin leer se borra, sin importar cuánto tiempo pase.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
