import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { doc, updateDoc } from 'firebase/firestore'
import { db } from '../../firebase.js'
import { useAuth } from '../../context/AuthContext.jsx'
import AuthSplitLayout from '../../components/auth/AuthSplitLayout.jsx'
import { IconId, IconArrowRight } from '../../components/auth/AuthIcons.jsx'
import registerHero from '../../assets/images/auth/register-hero.jpg'
import '../../components/auth/AuthForm.css'

// Se muestra una sola vez, justo después de que alguien entra por primera
// vez con Google: esa cuenta ya tiene perfil en usuarios/{uid} (lo crea
// ensureUserProfile), pero sin cédula/DIMEX porque Google no la provee.
// Acá se la pedimos antes de dejarlo seguir a donde iba.
export default function CompletarPerfil() {
  const { user, perfil } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'

  const [tipoCedula, setTipoCedula] = useState('cedula')
  const [cedula, setCedula] = useState('')
  const [telefono, setTelefono] = useState('')
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  // Si ya tiene cédula guardada (perfil completo o entró por esta pantalla
  // antes), no hay nada que pedirle: seguimos de largo.
  if (perfil?.cedula) {
    return <Navigate to={from} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) return
    setStatus('sending')
    setError('')
    try {
      await updateDoc(doc(db, 'usuarios', user.uid), {
        cedula: cedula.trim(),
        tipoCedula,
        telefono: telefono.trim(),
      })
      navigate(from, { replace: true })
    } catch (err) {
      console.error('Error al guardar el perfil:', err)
      setError('No se pudo guardar. Intenta de nuevo.')
      setStatus('idle')
    }
  }

  return (
    <AuthSplitLayout
      image={registerHero}
      imageAlt="Vista aérea de la costa y comunidad de Golfito, Puntarenas"
      imageTitle="Ya casi estás lista/o"
      imageSubtitle="Nos falta un dato para poder identificarte en tus reservas."
    >
      <div className="auth-card">
        <h1>Completa tu perfil</h1>
        <p className="auth-card__subtitle">
          Necesitamos tu cédula o DIMEX para asociarlo a tu cuenta antes de que reserves un tour.
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span className="auth-field__label">Tipo de identificación</span>
            <span className="auth-field__control">
              <select
                value={tipoCedula}
                onChange={(e) => setTipoCedula(e.target.value)}
                style={{ border: 'none', width: '100%', background: 'transparent' }}
              >
                <option value="cedula">Cédula</option>
                <option value="dimex">DIMEX</option>
                <option value="pasaporte">Pasaporte</option>
              </select>
            </span>
          </label>

          <label className="auth-field">
            <span className="auth-field__label">Cédula / DIMEX</span>
            <span className="auth-field__control">
              <IconId className="auth-field__icon" />
              <input
                type="text"
                required
                value={cedula}
                onChange={(e) => setCedula(e.target.value)}
                placeholder="0-0000-0000"
              />
            </span>
          </label>

          <label className="auth-field">
            <span className="auth-field__label">Teléfono (opcional)</span>
            <span className="auth-field__control">
              <input
                type="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="+506 8888-8888"
              />
            </span>
          </label>

          {error && <p className="form-note form-note--error">{error}</p>}

          <button type="submit" className="auth-btn auth-btn--primary" disabled={status === 'sending'}>
            {status === 'sending' ? 'Guardando…' : 'Continuar'}
            <IconArrowRight />
          </button>
        </form>
      </div>
    </AuthSplitLayout>
  )
}
