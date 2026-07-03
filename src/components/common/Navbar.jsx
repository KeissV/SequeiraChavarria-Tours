import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { limpiarBorrador } from '../../utils/reservaDraft.js'
import './Navbar.css'

const linksBase = [
  { to: '/', label: 'Inicio' },
  { to: '/tours', label: 'Tours' },
]

const linksFin = [
  { to: '/nosotros', label: 'Nosotros' },
  { to: '/contacto', label: 'Contacto' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  // Cierra el menú móvil al cambiar el tamaño de pantalla a desktop
  useEffect(() => {
    const onResize = () => window.innerWidth > 860 && setOpen(false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Cierra el menú de usuario al hacer clic afuera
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

  // Con sesión iniciada se agrega "Mis Reservas" entre Tours y Nosotros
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
              <button type="button" className="navbar__bell" aria-label="Notificaciones">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 8a6 6 0 0 1 12 0c0 3.5 1 5 2 6H4c1-1 2-2.5 2-6Z" />
                  <path d="M9.5 18a2.5 2.5 0 0 0 5 0" />
                </svg>
              </button>
              <button type="button" className="navbar__logout-mobile" onClick={handleLogout}>
                Cerrar sesión
              </button>
            </div>
          )}
        </nav>

        {user && (
          <div className="navbar__session navbar__session--desktop" ref={menuRef}>
            <button type="button" className="navbar__bell" aria-label="Notificaciones">
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 8a6 6 0 0 1 12 0c0 3.5 1 5 2 6H4c1-1 2-2.5 2-6Z" />
                <path d="M9.5 18a2.5 2.5 0 0 0 5 0" />
              </svg>
            </button>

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
