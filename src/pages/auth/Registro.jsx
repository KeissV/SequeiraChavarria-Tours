import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { createUserWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, updateProfile } from 'firebase/auth'
import { auth } from '../../firebase.js'
import { ensureUserProfile } from '../../utils/userProfile.js'
import AuthSplitLayout from '../../components/auth/AuthSplitLayout.jsx'
import { IconUser, IconId, IconMail, IconLock, IconGoogle, IconArrowRight } from '../../components/auth/AuthIcons.jsx'
import registerHero from '../../assets/images/auth/register-hero.jpg'
import '../../components/auth/AuthForm.css'

// pantalla para crear una cuenta nueva, con correo/contraseña o con Google
export default function Registro() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'
  const [form, setForm] = useState({ nombre: '', cedula: '', correo: '', clave: '' })
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      const credenciales = await createUserWithEmailAndPassword(auth, form.correo, form.clave)
      // guardo el nombre en el perfil de Firebase Auth para poder saludarlo
      // y mostrar sus iniciales en el navbar
      await updateProfile(credenciales.user, { displayName: form.nombre })
      await ensureUserProfile(credenciales.user, { nombre: form.nombre, cedula: form.cedula })
      navigate(from, { replace: true })
    } catch (err) {
      console.error('Error al crear la cuenta:', err)
      setError('No se pudo crear la cuenta. Verifica los datos e intenta de nuevo.')
      setStatus('idle')
    }
  }

  const handleGoogle = async () => {
    setError('')
    try {
      const credenciales = await signInWithPopup(auth, new GoogleAuthProvider())
      const esNuevo = await ensureUserProfile(credenciales.user)
      if (esNuevo) {
        navigate('/completar-perfil', { replace: true, state: { from } })
      } else {
        navigate(from, { replace: true })
      }
    } catch (err) {
      console.error('Error con Google:', err)
      setError('No se pudo continuar con Google.')
    }
  }

  return (
    <AuthSplitLayout
      image={registerHero}
      imageAlt="Vista aérea de la costa y comunidad de Golfito, Puntarenas"
      imageTitle="Explora lo extraordinario"
      imageSubtitle="Únete a nuestra comunidad y descubre los secretos mejor guardados de Costa Rica con expertos locales."
    >
      <div className="auth-card">
        <h1>Crear cuenta</h1>
        <p className="auth-card__subtitle">Regístrate para empezar a planear tu próxima aventura.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span className="auth-field__label">Nombre Completo</span>
            <span className="auth-field__control">
              <IconUser className="auth-field__icon" />
              <input
                type="text"
                name="nombre"
                required
                value={form.nombre}
                onChange={handleChange}
                placeholder="Ej. Juan Pérez"
              />
            </span>
          </label>

          <label className="auth-field">
            <span className="auth-field__label">Cédula o DIMEX</span>
            <span className="auth-field__control">
              <IconId className="auth-field__icon" />
              <input
                type="text"
                name="cedula"
                required
                value={form.cedula}
                onChange={handleChange}
                placeholder="0-0000-0000"
              />
            </span>
          </label>

          <label className="auth-field">
            <span className="auth-field__label">Correo Electrónico</span>
            <span className="auth-field__control">
              <IconMail className="auth-field__icon" />
              <input
                type="email"
                name="correo"
                required
                value={form.correo}
                onChange={handleChange}
                placeholder="nombre@ejemplo.com"
              />
            </span>
          </label>

          <label className="auth-field">
            <span className="auth-field__label">Contraseña</span>
            <span className="auth-field__control">
              <IconLock className="auth-field__icon" />
              <input
                type="password"
                name="clave"
                required
                minLength={8}
                value={form.clave}
                onChange={handleChange}
                placeholder="••••••••"
              />
            </span>
            <span className="auth-field__hint">Mínimo 8 caracteres.</span>
          </label>

          {error && <p className="form-note form-note--error">{error}</p>}

          <button type="submit" className="auth-btn auth-btn--primary" disabled={status === 'sending'}>
            {status === 'sending' ? 'Creando cuenta…' : 'Crear Cuenta'}
            <IconArrowRight />
          </button>

          <div className="auth-divider auth-divider--caps"><span>O continúa con</span></div>

          <button type="button" className="auth-btn auth-btn--google" onClick={handleGoogle}>
            <IconGoogle />
            Continuar con Google
          </button>

          <p className="auth-card__footer">
            ¿Ya tienes una cuenta? <Link to="/login" className="auth-link">Iniciar Sesión</Link>
          </p>
        </form>
      </div>
    </AuthSplitLayout>
  )
}
