import { useState } from 'react'
import { useAdminUsuarios } from '../../context/AdminUsuariosContext.jsx'
import { crearAdministrador } from '../../utils/adminUsers.js'
import { IconFilter, IconEdit, IconTrash, IconPlus, IconClose } from '../../components/admin/AdminIcons.jsx'
import './AdminUsuarios.css'

// convierte la fecha de registro de Firestore a un texto legible
function formatFecha(timestamp) {
  if (!timestamp?.toDate) return '—'
  return timestamp.toDate().toLocaleDateString('es-CR', { day: '2-digit', month: 'short', year: 'numeric' })
}

const NUEVO_ADMIN_VACIO = { nombre: '', correo: '', cedula: '' }

// gestión de usuarios: la tabla de clientes registrados, más la sección
// aparte para dar de alta o quitar administradores del panel
export default function AdminUsuarios() {
  const { clientes, administradores, actualizarAdministrador, eliminarAdministrador } = useAdminUsuarios()
  const [editandoId, setEditandoId] = useState(null)
  const [form, setForm] = useState({ nombre: '', correo: '' })

  const [panelNuevoAbierto, setPanelNuevoAbierto] = useState(false)
  const [nuevoAdmin, setNuevoAdmin] = useState(NUEVO_ADMIN_VACIO)
  const [creando, setCreando] = useState(false)
  const [errorCreacion, setErrorCreacion] = useState('')

  const [panelFiltroAbierto, setPanelFiltroAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [filtroFechaDesde, setFiltroFechaDesde] = useState('')
  const [filtroFechaHasta, setFiltroFechaHasta] = useState('')

  const limpiarFiltros = () => {
    setBusqueda('')
    setFiltroFechaDesde('')
    setFiltroFechaHasta('')
  }

  const clientesFiltrados = clientes.filter((c) => {
    const q = busqueda.trim().toLowerCase()
    if (q && !`${c.nombre} ${c.correo} ${c.cedula}`.toLowerCase().includes(q)) return false

    const fechaRegistro = c.fechaRegistro?.toDate?.()
    if (filtroFechaDesde) {
      if (!fechaRegistro || fechaRegistro < new Date(filtroFechaDesde)) return false
    }
    if (filtroFechaHasta) {
      const hasta = new Date(filtroFechaHasta)
      hasta.setHours(23, 59, 59, 999)
      if (!fechaRegistro || fechaRegistro > hasta) return false
    }
    return true
  })

  const empezarEdicion = (admin) => {
    setEditandoId(admin.id)
    setForm({ nombre: admin.nombre, correo: admin.correo })
  }

  const cancelarEdicion = () => setEditandoId(null)

  const guardarEdicion = (id) => {
    actualizarAdministrador(id, form)
    setEditandoId(null)
  }

  const eliminar = (admin) => {
    if (window.confirm(`¿Eliminar a ${admin.nombre} de los usuarios administradores?`)) {
      eliminarAdministrador(admin.id)
    }
  }

  const handleCrearAdmin = async (e) => {
    e.preventDefault()
    setErrorCreacion('')
    setCreando(true)
    try {
      await crearAdministrador(nuevoAdmin)
      setNuevoAdmin(NUEVO_ADMIN_VACIO)
      setPanelNuevoAbierto(false)
      window.alert(`Cuenta creada para ${nuevoAdmin.correo}. Le enviamos un correo para que defina su contraseña.`)
    } catch (err) {
      console.error('Error al crear administrador:', err)
      setErrorCreacion(
        err.code === 'auth/email-already-in-use'
          ? 'Ya existe una cuenta con ese correo.'
          : 'No se pudo crear la cuenta. Intenta de nuevo.'
      )
    } finally {
      setCreando(false)
    }
  }

  return (
    <div className="admin-usuarios">
      <div className="admin-page-head">
        <div>
          <h1>Gestión de Usuarios</h1>
          <p>Administra la información de los clientes registrados.</p>
        </div>
        <div className="admin-page-head__actions">
          <button
            type="button"
            className="btn-admin btn-admin--outline"
            onClick={() => setPanelFiltroAbierto((v) => !v)}
          >
            <IconFilter />
            Filtrar
          </button>
        </div>
      </div>

      {panelFiltroAbierto && (
        <section className="admin-card admin-filtro-panel">
          <div className="admin-card__body admin-filtro-panel__body">
            <label className="admin-filtro-panel__campo">
              Buscar cliente (nombre, correo o cédula)
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Ej. Ana Rojas, ana@correo.com..."
              />
            </label>
            <label className="admin-filtro-panel__campo">
              Registrado — desde
              <input type="date" value={filtroFechaDesde} onChange={(e) => setFiltroFechaDesde(e.target.value)} />
            </label>
            <label className="admin-filtro-panel__campo">
              Registrado — hasta
              <input type="date" value={filtroFechaHasta} onChange={(e) => setFiltroFechaHasta(e.target.value)} />
            </label>
            <button type="button" className="btn-admin btn-admin--outline admin-filtro-panel__limpiar" onClick={limpiarFiltros}>
              Limpiar filtros
            </button>
          </div>
        </section>
      )}

      <section className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombre del Cliente</th>
                <th>Cédula / DIMEX</th>
                <th>Correo Electrónico</th>
                <th>Teléfono</th>
                <th>Fecha Registro</th>
              </tr>
            </thead>
            <tbody>
              {clientesFiltrados.map((c) => (
                <tr key={c.id}>
                  <td data-label="Nombre del Cliente">{c.nombre}</td>
                  <td data-label="Cédula / DIMEX">{c.cedula}</td>
                  <td data-label="Correo Electrónico">{c.correo}</td>
                  <td data-label="Teléfono">{c.telefono}</td>
                  <td data-label="Fecha Registro">{formatFecha(c.fechaRegistro)}</td>
                </tr>
              ))}

              {clientesFiltrados.length === 0 && (
                <tr>
                  <td colSpan={5} className="admin-empty">
                    {clientes.length === 0 ? 'Todavía no hay clientes registrados.' : 'Ningún cliente coincide con esa búsqueda.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="admin-usuarios__admins-head">
        <div>
          <h2>Usuarios Administradores</h2>
          <p>Gestión de personal con acceso al sistema.</p>
        </div>
        <button type="button" className="btn-admin btn-admin--primary" onClick={() => setPanelNuevoAbierto((v) => !v)}>
          <IconPlus />
          Agregar Administrador
        </button>
      </div>

      {panelNuevoAbierto && (
        <section className="admin-card admin-usuarios__nuevo-panel">
          <div className="admin-card__head">
            <h3>Nuevo Administrador</h3>
            <button
              type="button"
              className="admin-usuarios__nuevo-cerrar"
              onClick={() => setPanelNuevoAbierto(false)}
              aria-label="Cerrar"
            >
              <IconClose />
            </button>
          </div>
          <form className="admin-card__body admin-usuarios__nuevo-form" onSubmit={handleCrearAdmin}>
            <div className="admin-field">
              <label htmlFor="nuevo-nombre">Nombre completo</label>
              <input
                id="nuevo-nombre"
                type="text"
                required
                value={nuevoAdmin.nombre}
                onChange={(e) => setNuevoAdmin((p) => ({ ...p, nombre: e.target.value }))}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="nuevo-correo">Correo electrónico</label>
              <input
                id="nuevo-correo"
                type="email"
                required
                value={nuevoAdmin.correo}
                onChange={(e) => setNuevoAdmin((p) => ({ ...p, correo: e.target.value }))}
              />
            </div>
            <div className="admin-field">
              <label htmlFor="nuevo-cedula">Cédula / DIMEX (opcional)</label>
              <input
                id="nuevo-cedula"
                type="text"
                value={nuevoAdmin.cedula}
                onChange={(e) => setNuevoAdmin((p) => ({ ...p, cedula: e.target.value }))}
              />
            </div>

            {errorCreacion && <p className="form-note form-note--error">{errorCreacion}</p>}
            <p className="admin-usuarios__nuevo-hint">
              Se crea la cuenta y le enviamos un correo para que defina su propia contraseña.
            </p>

            <button type="submit" className="btn-admin btn-admin--primary" disabled={creando}>
              {creando ? 'Creando…' : 'Crear Administrador'}
            </button>
          </form>
        </section>
      )}

      <section className="admin-card">
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Cédula / DIMEX</th>
                <th>Correo Electrónico</th>
                <th>Rol</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {administradores.map((a) =>
                editandoId === a.id ? (
                  <tr key={a.id} className="is-editing">
                    <td data-label="Nombre">
                      <input
                        className="admin-inline-input"
                        value={form.nombre}
                        onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                      />
                    </td>
                    <td data-label="Cédula / DIMEX">{a.cedula}</td>
                    <td data-label="Correo Electrónico">
                      <input
                        className="admin-inline-input"
                        value={form.correo}
                        onChange={(e) => setForm((p) => ({ ...p, correo: e.target.value }))}
                      />
                    </td>
                    <td data-label="Rol">Administrador</td>
                    <td data-label="Acciones">
                      <div className="admin-usuarios__acciones">
                        <button type="button" className="btn-admin btn-admin--primary" onClick={() => guardarEdicion(a.id)}>
                          Guardar
                        </button>
                        <button type="button" className="btn-admin btn-admin--outline" onClick={cancelarEdicion}>
                          Cancelar
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={a.id}>
                    <td data-label="Nombre">{a.nombre}</td>
                    <td data-label="Cédula / DIMEX">{a.cedula}</td>
                    <td data-label="Correo Electrónico">{a.correo}</td>
                    <td data-label="Rol">Administrador</td>
                    <td data-label="Acciones">
                      <div className="admin-usuarios__acciones">
                        <button type="button" className="btn-admin btn-admin--outline btn-admin--sm" onClick={() => empezarEdicion(a)}>
                          <IconEdit />
                          Editar
                        </button>
                        <button
                          type="button"
                          className="btn-admin btn-admin--danger-outline btn-admin--sm"
                          onClick={() => eliminar(a)}
                        >
                          <IconTrash />
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              )}

              {administradores.length === 0 && (
                <tr>
                  <td colSpan={5} className="admin-empty">
                    No hay usuarios administradores registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
