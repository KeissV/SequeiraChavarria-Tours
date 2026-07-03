import './ConfirmModal.css'

// modal genérico de confirmación, con el mismo estilo de botones (.btn) del
// resto del sitio. lo uso por ejemplo para avisar "necesitás iniciar sesión"
// antes de mandar a la persona a /login
export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Continuar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}) {
  if (!open) return null

  return (
    <div className="confirm-modal__overlay" onClick={onCancel}>
      <div
        className="confirm-modal__card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-modal-title">{title}</h2>
        <p>{message}</p>
        <div className="confirm-modal__actions">
          {onCancel && (
            <button type="button" className="btn btn-outline" onClick={onCancel}>
              {cancelLabel}
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
