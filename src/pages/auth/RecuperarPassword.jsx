import { useState } from 'react'
import { Link } from 'react-router-dom'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../../firebase.js'
import { IconMail, IconArrowLeft, IconLockRefresh } from '../../components/auth/AuthIcons.jsx'
import '../../components/auth/AuthForm.css'
import './RecuperarPassword.css'

// pantalla de "olvidé mi contraseña": le pide el correo y Firebase Auth se
// encarga de mandarle el enlace para cambiarla (yo no manejo contraseñas)
export default function RecuperarPassword() {
  const [correo, setCorreo] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      await sendPasswordResetEmail(auth, correo)
      setStatus('sent')
    } catch (err) {
      console.error('Error al enviar instrucciones:', err)
      setError('No pudimos enviar el correo. Verifica la dirección e intenta de nuevo.')
      setStatus('idle')
    }
  }

  return (
    <div className="recover">
      <div className="recover__wrap">
        <p className="recover__brand">Sequeira Chavarría Tours</p>

        <div className="auth-card recover__card">
          <div className="recover__icon">
            <IconLockRefresh />
          </div>

          <h1>Recuperar Contraseña</h1>
          <p className="auth-card__subtitle">
            Ingresa tu correo electrónico y te enviaremos las instrucciones para restablecer tu contraseña.
          </p>

          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="auth-field">
              <span className="auth-field__label">Correo Electrónico</span>
              <span className="auth-field__control">
                <IconMail className="auth-field__icon" />
                <input
                  type="email"
                  name="correo"
                  required
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="ejemplo@correo.com"
                />
              </span>
            </label>

            {status === 'sent' && (
              <p className="form-note form-note--success">
                Instrucciones enviadas. Revisa tu bandeja de entrada.
              </p>
            )}
            {error && <p className="form-note form-note--error">{error}</p>}

            <button type="submit" className="auth-btn auth-btn--primary" disabled={status === 'sending'}>
              {status === 'sending' ? 'Enviando…' : 'Enviar Instrucciones'}
            </button>

            <Link to="/login" className="recover__back">
              <IconArrowLeft />
              Volver al Inicio de Sesión
            </Link>
          </form>
        </div>
      </div>
    </div>
  )
}
