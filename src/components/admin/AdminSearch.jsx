import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTours } from '../../context/ToursContext.jsx'
import { useAdminReservas } from '../../context/AdminReservasContext.jsx'
import { useAdminUsuarios } from '../../context/AdminUsuariosContext.jsx'
import { IconSearch } from './AdminIcons.jsx'
import './AdminSearch.css'

const LIMITE_POR_GRUPO = 4

function coincide(texto, query) {
  return (texto || '').toLowerCase().includes(query)
}

// Buscador global del panel: junta resultados de tours, reservas y clientes
// ya cargados por sus respectivos contexts (sin pegarle otra vez a
// Firestore) y navega a la pantalla correspondiente al elegir uno.
export default function AdminSearch() {
  const navigate = useNavigate()
  const { tours } = useTours()
  const { reservas } = useAdminReservas()
  const { clientes } = useAdminUsuarios()
  const [query, setQuery] = useState('')
  const [abierto, setAbierto] = useState(false)

  const resultados = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (q.length < 2) return null

    return {
      tours: tours.filter((t) => coincide(t.nombre, q)).slice(0, LIMITE_POR_GRUPO),
      reservas: reservas
        .filter((r) => coincide(r.nombre, q) || coincide(r.tourNombre, q) || coincide(r.correo, q))
        .slice(0, LIMITE_POR_GRUPO),
      clientes: clientes.filter((c) => coincide(c.nombre, q) || coincide(c.correo, q)).slice(0, LIMITE_POR_GRUPO),
    }
  }, [query, tours, reservas, clientes])

  const hayResultados =
    resultados && (resultados.tours.length > 0 || resultados.reservas.length > 0 || resultados.clientes.length > 0)

  const ir = (ruta) => {
    navigate(ruta)
    setQuery('')
    setAbierto(false)
  }

  return (
    <div className="admin-search">
      <label className="admin-topbar__search">
        <IconSearch />
        <input
          type="text"
          placeholder="Buscar operaciones..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setAbierto(true)}
          onBlur={() => setTimeout(() => setAbierto(false), 150)}
        />
      </label>

      {abierto && resultados && (
        <div className="admin-search__panel">
          {!hayResultados && <p className="admin-search__vacio">Sin resultados para "{query}".</p>}

          {resultados.tours.length > 0 && (
            <div className="admin-search__grupo">
              <span className="admin-search__grupo-label">Tours</span>
              {resultados.tours.map((t) => (
                <button key={t.id} type="button" onClick={() => ir(`/admin/tours/${t.id}/editar`)}>
                  {t.nombre}
                </button>
              ))}
            </div>
          )}

          {resultados.reservas.length > 0 && (
            <div className="admin-search__grupo">
              <span className="admin-search__grupo-label">Reservas</span>
              {resultados.reservas.map((r) => (
                <button key={r.id} type="button" onClick={() => ir(`/admin/reservas/${r.id}`)}>
                  {r.nombre} · {r.tourNombre}
                </button>
              ))}
            </div>
          )}

          {resultados.clientes.length > 0 && (
            <div className="admin-search__grupo">
              <span className="admin-search__grupo-label">Clientes</span>
              {resultados.clientes.map((c) => (
                <button key={c.id} type="button" onClick={() => ir('/admin/usuarios')}>
                  {c.nombre} · {c.correo}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
