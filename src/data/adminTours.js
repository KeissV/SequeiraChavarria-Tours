// Constantes y helpers compartidos por el panel de admin de tours.
// Los tours en sí viven en Firestore (ver context/ToursContext.jsx).

export const CATEGORIAS_TOUR = ['Naturaleza', 'Aventura', 'Popular', 'Temporal']

export function calcularMontoTour(tour, personas) {
  if (!tour) return 0
  const extra = Math.max(0, personas - tour.personasBase)
  return tour.precioBase + extra * tour.precioPersonaAdicional
}

export function tourVacio() {
  return {
    id: '',
    nombre: '',
    categoria: CATEGORIAS_TOUR[0],
    duracionHoras: '',
    descripcionCorta: '',
    descripcionLarga: [''],
    imagen: '',
    imagenHero: '',
    galeria: [],
    lugarSalida: { nombre: '', descripcion: '' },
    precioBase: '',
    personasBase: 5,
    precioPersonaAdicional: '',
    activo: true,
    promocion: false,
  }
}
