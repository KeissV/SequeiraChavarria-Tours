import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { limpiarBorrador } from '../../utils/reservaDraft.js'
import NotifBell from './NotifBell.jsx'
import './Navbar.css'

const linksBase = [
  { to: '/', label: 'Inicio' },
  { to: '/tours', label: 'Tours' },
]

const linksFin = [
  { to: '/nosotros', label: 'Nosotros' },
  { to: '/contacto', label: 'Contacto' },
]

// barra de navegación del sitio de clientes: links, campana de
// notificaciones y el menú de usuario (o el botón de "Iniciar sesión" si no
// hay sesión). el menú móvil y el dropdown de usuario son estados aparte,
// cada uno con su propio "cerrar si le doy clic afuera / si agrando la ventana"
export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  // cierra el menú móvil si agrandan la ventana a tamaño desktop
  useEffect(() => {
    const onResize = () => window.innerWidth > 860 && setOpen(false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // cierra el menú de usuario si le dan clic afuera
  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const iniciales = (user?.displayName || user?.email || '?')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const handleLogout = async () => {
    setMenuOpen(false)
    setOpen(false)
    await logout()
    navigate('/')
  }

  // con sesión iniciada agrego "Mis Reservas" entre Tours y Nosotros
  const links = user ? [...linksBase, { to: '/mis-reservas', label: 'Mis Reservas' }, ...linksFin] : [...linksBase, ...linksFin]

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <NavLink
          to="/"
          className="navbar__brand"
          onClick={() => {
            setOpen(false)
            limpiarBorrador()
          }}
        >
          Sequeira Chavarría <span>Tours</span>
        </NavLink>

        <nav className={`navbar__links ${open ? 'is-open' : ''}`}>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) => (isActive ? 'is-active' : '')}
              onClick={() => {
                setOpen(false)
                if (link.to === '/') limpiarBorrador()
              }}
            >
              {link.label}
            </NavLink>
          ))}

          {!user && (
            <NavLink to="/login" className="navbar__cta btn btn-primary btn-sm" onClick={() => setOpen(false)}>
              Iniciar sesión
            </NavLink>
          )}

          {user && (
            <div className="navbar__session navbar__session--mobile">
              <NotifBell />
              <button type="button" className="navbar__logout-mobile" onClick={handleLogout}>
                Cerrar sesión
              </button>
            </div>
          )}
        </nav>

        {user && (
          <div className="navbar__session navbar__session--desktop" ref={menuRef}>
            <NotifBell />

            <button
              type="button"
              className="navbar__avatar"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              {iniciales}
            </button>

            {menuOpen && (
              <div className="navbar__dropdown" role="menu">
                <p className="navbar__dropdown-name">{user.displayName || 'Mi cuenta'}</p>
                <p className="navbar__dropdown-email">{user.email}</p>
                <NavLink to="/mis-reservas" className="navbar__dropdown-item" onClick={() => setMenuOpen(false)}>
                  Mis Reservas
                </NavLink>
                <button type="button" className="navbar__dropdown-item navbar__dropdown-item--danger" onClick={handleLogout}>
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        )}

        <button
          className="navbar__toggle"
          aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  )
}
