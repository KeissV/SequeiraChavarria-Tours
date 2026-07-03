import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { AdminReservasProvider } from '../context/AdminReservasContext.jsx'
import { AdminUsuariosProvider } from '../context/AdminUsuariosContext.jsx'
import { AdminMensajesProvider } from '../context/AdminMensajesContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import AdminSearch from '../components/admin/AdminSearch.jsx'
import AdminNotifBell from '../components/admin/AdminNotifBell.jsx'
import AdminAyudaModal from '../components/admin/AdminAyudaModal.jsx'
import {
  IconGrid,
  IconCalendar,
  IconCompass,
  IconUsers,
  IconBarChart,
  IconLogout,
  IconHelp,
  IconMail,
} from '../components/admin/AdminIcons.jsx'
import './AdminLayout.css'

// saca las iniciales del admin para el círculo de avatar de la barra superior
function iniciales(nombre) {
  if (!nombre) return 'A'
  const partes = nombre.trim().split(/\s+/)
  return ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase() || 'A'
}

// ítems del menú lateral. cada sección ya tiene su propia pantalla y ruta
const NAV_ITEMS = [
  { to: '/admin', label: 'Panel de Control', icon: IconGrid, end: true },
  { to: '/admin/reservas', label: 'Reservas', icon: IconCalendar },
  { to: '/admin/tours', label: 'Tours', icon: IconCompass },
  { to: '/admin/usuarios', label: 'Usuarios', icon: IconUsers },
  { to: '/admin/mensajes', label: 'Mensajes', icon: IconMail },
  { to: '/admin/reportes', label: 'Reportes', icon: IconBarChart },
]

// esqueleto del panel de admin: sidebar con el menú, barra superior con
// búsqueda/notificaciones/ayuda, y en el medio la pantalla activa (Outlet)
export default function AdminLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [ayudaAbierta, setAyudaAbierta] = useState(false)
  const navigate = useNavigate()
  const { logout, perfil } = useAuth()

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <AdminReservasProvider>
      <AdminUsuariosProvider>
      <AdminMensajesProvider>
      <div className="admin-shell">
        {menuAbierto && <div className="admin-shell__scrim" onClick={() => setMenuAbierto(false)} />}

        <aside className={`admin-sidebar ${menuAbierto ? 'is-open' : ''}`}>
          <div className="admin-sidebar__brand">
            <span className="admin-sidebar__brand-name">Sequeira Chavarría Tours</span>
            <span className="admin-sidebar__brand-sub">Operaciones Locales</span>
          </div>

          <nav className="admin-sidebar__nav">
            {NAV_ITEMS.map((item) =>
              item.to ? (
                <NavLink
                  key={item.label}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `admin-sidebar__link ${isActive ? 'is-active' : ''}`}
                  onClick={() => setMenuAbierto(false)}
                >
                  <item.icon />
                  {item.label}
                </NavLink>
              ) : (
                <span key={item.label} className="admin-sidebar__link is-disabled" aria-disabled="true">
                  <item.icon />
                  {item.label}
                </span>
              )
            )}
          </nav>

          <button type="button" className="admin-sidebar__logout" onClick={handleLogout}>
            <IconLogout />
            Cerrar Sesión
          </button>
        </aside>

        <div className="admin-shell__main">
          <header className="admin-topbar">
            <button
              type="button"
              className="admin-topbar__burger"
              onClick={() => setMenuAbierto((v) => !v)}
              aria-label="Abrir menú"
            >
              <span />
              <span />
              <span />
            </button>

            <h1 className="admin-topbar__title">Admin Sequeira Chavarría Tours</h1>

            <div className="admin-topbar__actions">
              <AdminSearch />

              <AdminNotifBell />

              <button
                type="button"
                className="admin-topbar__icon-btn"
                aria-label="Ayuda"
                title="Guía rápida del panel"
                onClick={() => setAyudaAbierta(true)}
              >
                <IconHelp />
              </button>

              <span className="admin-topbar__avatar" title={perfil?.nombre || 'Administrador'}>
                {iniciales(perfil?.nombre)}
              </span>
            </div>
          </header>

          <main className="admin-content">
            <Outlet />
          </main>
        </div>
      </div>

      <AdminAyudaModal open={ayudaAbierta} onCerrar={() => setAyudaAbierta(false)} />
      </AdminMensajesProvider>
      </AdminUsuariosProvider>
    </AdminReservasProvider>
  )
}
