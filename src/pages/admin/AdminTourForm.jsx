import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useTours } from '../../context/ToursContext.jsx'
import { CATEGORIAS_TOUR, tourVacio } from '../../data/adminTours.js'
import { fileToCompressedDataUrl } from '../../utils/imageUpload.js'
import { IconCamera, IconTrash } from '../../components/admin/AdminIcons.jsx'
import './AdminTourForm.css'

const MAX_IMAGENES = 4

// formulario para crear o editar un tour (según "modo"): datos generales,
// precios, estado y las fotos, todo en un solo lugar
export default function AdminTourForm({ modo }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getTourById, crearTour, actualizarTour } = useTours()

  const esEdicion = modo === 'editar'
  const tourExistente = esEdicion ? getTourById(id) : null
  const [form, setForm] = useState(() => (esEdicion && tourExistente ? { ...tourExistente } : tourVacio()))
  const [descripcionLargaTexto, setDescripcionLargaTexto] = useState(() =>
    (esEdicion && tourExistente ? tourExistente.descripcionLarga : tourVacio().descripcionLarga).join('\n\n')
  )
  // una sola lista de hasta 4 imágenes: la primera es la principal (portada
  // + hero del detalle), las otras 3 arman el collage de la galería
  const [imagenes, setImagenes] = useState(() =>
    esEdicion && tourExistente ? [tourExistente.imagen, ...(tourExistente.galeria || [])].filter(Boolean).slice(0, MAX_IMAGENES) : []
  )
  const [subiendoImagen, setSubiendoImagen] = useState(false)
  const [errorImagen, setErrorImagen] = useState('')
  const [errorGuardado, setErrorGuardado] = useState('')
  const [guardando, setGuardando] = useState(false)

  if (esEdicion && !tourExistente) {
    return (
      <div className="admin-tour-form">
        <div className="admin-card admin-empty">No encontramos este tour. Puede que ya haya sido eliminado.</div>
      </div>
    )
  }

  const actualizar = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }))

  const agregarImagen = async (file) => {
    if (!file || imagenes.length >= MAX_IMAGENES) return
    setSubiendoImagen(true)
    setErrorImagen('')
    try {
      const dataUrl = await fileToCompressedDataUrl(file)
      setImagenes((prev) => [...prev, dataUrl])
    } catch (err) {
      console.error('Error al procesar la imagen:', err)
      setErrorImagen(err.message || 'No se pudo procesar la imagen.')
    } finally {
      setSubiendoImagen(false)
    }
  }

  const quitarImagen = (index) => setImagenes((prev) => prev.filter((_, i) => i !== index))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorGuardado('')
    const [principal, ...collage] = imagenes
    // "recomendaciones" ya no vive en Firestore (es contenido fijo del
    // diseño, ver TourDetalle.jsx) y "horarios" ahora es compartido entre
    // todos los tours (ver context/HorariosContext.jsx) — ninguno de los dos
    // se reenvía al guardar un tour individual
    const { recomendaciones: _recomendaciones, horarios: _horarios, ...formSinRecomendaciones } = form
    const datos = {
      ...formSinRecomendaciones,
      duracionHoras: Number(form.duracionHoras) || 0,
      precioBase: Number(form.precioBase) || 0,
      precioPersonaAdicional: Number(form.precioPersonaAdicional) || 0,
      descripcionLarga: descripcionLargaTexto
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean),
      // la primera imagen es la portada + hero del detalle; las otras 3
      // (si hay) arman el collage de la galería
      imagen: principal || '',
      imagenHero: principal || '',
      galeria: collage,
    }

    setGuardando(true)
    try {
      if (esEdicion) {
        await actualizarTour(tourExistente.id, datos)
      } else {
        await crearTour(datos)
      }
      navigate('/admin/tours')
    } catch (err) {
      console.error('Error al guardar el tour:', err)
      setErrorGuardado(
        err.code === 'invalid-argument'
          ? 'Las imágenes juntas pesan demasiado. Quitá alguna o probá con fotos más simples.'
          : 'No se pudo guardar el tour. Intenta de nuevo.'
      )
      setGuardando(false)
    }
  }

  return (
    <div className="admin-tour-form">
      <div className="admin-page-head">
        <div>
          <h1>{esEdicion ? 'Editar Tour' : 'Crear Nuevo Tour'}</h1>
          <p>{esEdicion ? 'Modifica los detalles y la disponibilidad del recorrido.' : 'Ingresa los detalles para publicar un nuevo recorrido.'}</p>
        </div>
        <div className="admin-page-head__actions">
          <button type="button" className="btn-admin btn-admin--outline" onClick={() => navigate('/admin/tours')}>
            Cancelar
          </button>
          <button type="submit" form="tour-form" className="btn-admin btn-admin--primary" disabled={guardando}>
            {guardando ? 'Guardando…' : esEdicion ? 'Guardar Cambios' : 'Crear Tour'}
          </button>
        </div>
      </div>

      {errorGuardado && (
        <p className="form-note form-note--error" style={{ marginBottom: 16 }}>
          {errorGuardado}
        </p>
      )}

      <form id="tour-form" onSubmit={handleSubmit} className="admin-form-grid">
        <div className="admin-form-main">
          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Información General</h3>
            </div>
            <div className="admin-card__body">
              <div className="admin-field-row">
                <div className="admin-field">
                  <label htmlFor="nombre">Nombre del Tour</label>
                  <input
                    id="nombre"
                    type="text"
                    placeholder="Ej: Aventura en los Manglares"
                    value={form.nombre}
                    onChange={(e) => actualizar('nombre', e.target.value)}
                    required
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor="duracion">Duración (Horas)</label>
                  <input
                    id="duracion"
                    type="number"
                    min="0"
                    step="0.5"
                    value={form.duracionHoras}
                    onChange={(e) => actualizar('duracionHoras', e.target.value)}
                  />
                </div>
              </div>

              <div className="admin-field">
                <label htmlFor="categoria">Categoría</label>
                <select id="categoria" value={form.categoria} onChange={(e) => actualizar('categoria', e.target.value)}>
                  {CATEGORIAS_TOUR.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="admin-field">
                <label htmlFor="breve">Descripción Breve</label>
                <textarea
                  id="breve"
                  rows={2}
                  value={form.descripcionCorta}
                  onChange={(e) => actualizar('descripcionCorta', e.target.value)}
                />
              </div>

              <div className="admin-field">
                <label htmlFor="detallada">Descripción Detallada</label>
                <textarea
                  id="detallada"
                  rows={5}
                  placeholder="Separá los párrafos con una línea en blanco."
                  value={descripcionLargaTexto}
                  onChange={(e) => setDescripcionLargaTexto(e.target.value)}
                />
              </div>

              <div className="admin-field-row">
                <div className="admin-field">
                  <label htmlFor="lugarNombre">Lugar de salida</label>
                  <input
                    id="lugarNombre"
                    type="text"
                    placeholder="Ej: Muelle de Golfito"
                    value={form.lugarSalida?.nombre || ''}
                    onChange={(e) => actualizar('lugarSalida', { ...form.lugarSalida, nombre: e.target.value })}
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor="lugarDescripcion">Detalle del punto de encuentro</label>
                  <input
                    id="lugarDescripcion"
                    type="text"
                    placeholder="Ej: Llegá 15 minutos antes de zarpar."
                    value={form.lugarSalida?.descripcion || ''}
                    onChange={(e) => actualizar('lugarSalida', { ...form.lugarSalida, descripcion: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Precios</h3>
            </div>
            <div className="admin-card__body">
              <div className="admin-field-row">
                <div className="admin-field">
                  <label htmlFor="precioBase">Precio Base (1–{form.personasBase || 5} personas)</label>
                  <input
                    id="precioBase"
                    type="number"
                    min="0"
                    placeholder="$"
                    value={form.precioBase}
                    onChange={(e) => actualizar('precioBase', e.target.value)}
                  />
                </div>
                <div className="admin-field">
                  <label htmlFor="precioExtra">Precio Persona Adicional</label>
                  <input
                    id="precioExtra"
                    type="number"
                    min="0"
                    placeholder="$"
                    value={form.precioPersonaAdicional}
                    onChange={(e) => actualizar('precioPersonaAdicional', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="admin-form-aside">
          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Estado del Tour</h3>
            </div>
            <div className="admin-card__body">
              <div className="admin-toggle-row">
                <span>Tour Activo</span>
                <label className="admin-switch">
                  <input type="checkbox" checked={form.activo} onChange={(e) => actualizar('activo', e.target.checked)} />
                  <span className="admin-switch__track" />
                </label>
              </div>
              <div className="admin-toggle-row">
                <span>Promoción</span>
                <label className="admin-switch">
                  <input
                    type="checkbox"
                    checked={form.promocion}
                    onChange={(e) => actualizar('promocion', e.target.checked)}
                  />
                  <span className="admin-switch__track" />
                </label>
              </div>
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card__head">
              <h3>Imágenes del Tour</h3>
            </div>
            <div className="admin-card__body">
              <p className="admin-tour-form__imagenes-hint">
                La primera es la principal (portada y hero). Las siguientes 3 arman el collage de la galería.
                Máximo {MAX_IMAGENES}.
              </p>

              <div className="admin-tour-form__imagenes-grid">
                {imagenes.map((src, i) => (
                  <div key={i} className="admin-tour-form__imagen-slot">
                    <img src={src} alt={i === 0 ? 'Imagen principal' : `Collage ${i}`} />
                    <span className="admin-tour-form__imagen-tag">{i === 0 ? 'Principal' : `Collage ${i}`}</span>
                    <button
                      type="button"
                      className="admin-tour-form__imagen-quitar"
                      onClick={() => quitarImagen(i)}
                      aria-label="Quitar imagen"
                    >
                      <IconTrash />
                    </button>
                  </div>
                ))}

                {imagenes.length < MAX_IMAGENES && (
                  <label className="admin-tour-form__upload">
                    <IconCamera />
                    {subiendoImagen ? 'Procesando…' : 'Añadir Imagen'}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      disabled={subiendoImagen}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        e.target.value = ''
                        if (file) agregarImagen(file)
                      }}
                    />
                  </label>
                )}
              </div>

              {errorImagen && <p className="form-note form-note--error">{errorImagen}</p>}
            </div>
          </section>
        </div>
      </form>
    </div>
  )
}
