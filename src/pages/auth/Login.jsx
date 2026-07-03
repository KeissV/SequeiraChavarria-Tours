import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth'
import { auth } from '../../firebase.js'
import { ensureUserProfile, fetchUserRole } from '../../utils/userProfile.js'
import AuthSplitLayout from '../../components/auth/AuthSplitLayout.jsx'
import { IconMail, IconLock, IconEye, IconEyeOff, IconGoogle, IconArrowRight } from '../../components/auth/AuthIcons.jsx'
import loginHero from '../../assets/images/auth/login-hero.jpg'
import '../../components/auth/AuthForm.css'

// pantalla de inicio de sesión: correo/contraseña o Google, y después manda
// a cada quien a donde le corresponde según su rol
export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  // si llegó acá porque intentó reservar sin sesión, ProtectedRoute o
  // TourDetalle mandan "from" para volver justo a donde estaba (el aviso de
  // "necesitás iniciar sesión" ya se mostró antes de llegar acá)
  const from = location.state?.from || '/'
  const [form, setForm] = useState({ correo: '', clave: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [status, setStatus] = useState('idle')
  const [error, setError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  // si el rol es admin lo mando al panel (salvo que ya viniera de camino a
  // una ruta de /admin específica, ahí respeto esa)
  const destinoSegunRol = (rol) => {
    if (rol === 'admin') return from.startsWith('/admin') ? from : '/admin'
    return from
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('sending')
    setError('')
    try {
      const credenciales = await signInWithEmailAndPassword(auth, form.correo, form.clave)
      const rol = await fetchUserRole(credenciales.user.uid)
      navigate(destinoSegunRol(rol), { replace: true })
    } catch (err) {
      console.error('Error de inicio de sesión:', err)
      setError('Correo o contraseña incorrectos.')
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
        const rol = await fetchUserRole(credenciales.user.uid)
        navigate(destinoSegunRol(rol), { replace: true })
      }
    } catch (err) {
      console.error('Error con Google:', err)
      setError('No se pudo iniciar sesión con Google.')
    }
  }

  return (
    <AuthSplitLayout
      image={loginHero}
      imageAlt="Vista aérea de la costa de Golfito, Puntarenas"
      imageTitle="Explora la esencia de Golfito"
      imageSubtitle="Únete a nosotros para vivir experiencias auténticas y tours diseñados profesionalmente por expertos locales."
    >
      <div className="auth-card">
        <h1>Bienvenido</h1>
        <p className="auth-card__subtitle">Inicia sesión para gestionar tus aventuras.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="auth-field">
            <span className="auth-field__label">Correo electrónico</span>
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
            <span className="auth-field__label auth-field__label--row">
              Contraseña
              <Link to="/recuperar-password" className="auth-link auth-link--inline">¿Olvidaste tu contraseña?</Link>
            </span>
            <span className="auth-field__control">
              <IconLock className="auth-field__icon" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="clave"
                required
                value={form.clave}
                onChange={handleChange}
                placeholder="••••••••"
              />
              <button
                type="button"
                className="auth-field__toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              >
                {showPassword ? <IconEyeOff /> : <IconEye />}
              </button>
            </span>
          </label>

          {error && <p className="form-note form-note--error">{error}</p>}

          <button type="submit" className="auth-btn auth-btn--primary" disabled={status === 'sending'}>
            {status === 'sending' ? 'Ingresando…' : 'Iniciar Sesión'}
            <IconArrowRight />
          </button>

          <div className="auth-divider"><span>O continúa con</span></div>

          <button type="button" className="auth-btn auth-btn--google" onClick={handleGoogle}>
            <IconGoogle />
            Continuar con Google
          </button>

          <p className="auth-card__footer">
            ¿No tienes una cuenta? <Link to="/registro" className="auth-link">Registrarse</Link>
          </p>
        </form>
      </div>
    </AuthSplitLayout>
  )
}
