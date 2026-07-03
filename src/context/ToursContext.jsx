import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../firebase.js'

// fuente única de los tours: tanto las páginas de cliente (Home, Tours,
// TourDetalle, Reservar, Pago, MisReservas) como el panel de admin leen y
// escriben de la misma colección "tours" a través de este contexto, que se
// monta una sola vez en main.jsx
const ToursContext = createContext(null)

// convierte el nombre de un tour nuevo en un id apto para Firestore (sin
// tildes, espacios ni símbolos raros), por ejemplo "Tour de Manglares" pasa
// a "tour-de-manglares"
function slugify(texto) {
  return (
    texto
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || `tour-${Date.now()}`
  )
}

export function ToursProvider({ children }) {
  const [tours, setTours] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'tours'),
      (snapshot) => {
        setTours(
          snapshot.docs
            .map((d) => {
              const data = d.data()
              return { id: d.id, ...data, duracion: `${data.duracionHoras ?? 0} Horas` }
            })
            .sort((a, b) => a.nombre.localeCompare(b.nombre))
        )
        setLoading(false)
      },
      (err) => {
        console.error('Error al cargar los tours:', err)
        setLoading(false)
      }
    )
    return unsubscribe
  }, [])

  const value = useMemo(
    () => ({
      tours,
      loading,
      getTourById: (id) => tours.find((t) => t.id === id),
      // crea un tour nuevo: arma el id a partir del nombre y guarda el resto
      // de los datos tal cual (sin "id" ni "duracion", que se calculan solos)
      crearTour: async (datos) => {
        const id = slugify(datos.nombre || 'nuevo-tour')
        const { id: _ignored, duracion: _duracion, ...resto } = datos
        await setDoc(doc(db, 'tours', id), resto)
        return id
      },
      // guarda los cambios de un tour existente
      actualizarTour: async (id, datos) => {
        const { id: _ignored, duracion: _duracion, ...resto } = datos
        await updateDoc(doc(db, 'tours', id), resto)
      },
      // prende o apaga un tour (el botón "Habilitar/Deshabilitar" en Gestión de Tours)
      toggleActivo: async (id) => {
        const tour = tours.find((t) => t.id === id)
        if (!tour) return
        await updateDoc(doc(db, 'tours', id), { activo: !tour.activo })
      },
      // borra un tour del catálogo por completo
      eliminarTour: async (id) => {
        await deleteDoc(doc(db, 'tours', id))
      },
    }),
    [tours, loading]
  )

  return <ToursContext.Provider value={value}>{children}</ToursContext.Provider>
}

// atajo para leer el catálogo de tours desde cualquier componente
export function useTours() {
  const ctx = useContext(ToursContext)
  if (!ctx) {
    throw new Error('useTours debe usarse dentro de <ToursProvider>')
  }
  return ctx
}
