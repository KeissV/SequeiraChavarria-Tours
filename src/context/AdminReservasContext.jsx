import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../firebase.js'
import { liberarOcupacion } from '../utils/disponibilidad.js'

// Estado compartido por el Panel de Control, Gestión de Reservas y el
// Detalle de Reserva del admin. Lee de la misma colección "reservas" de
// Firestore que llenan Pago.jsx (reserva de clientes) y MisReservas.jsx,
// así que cualquier reserva creada por un cliente aparece aquí también.
const AdminReservasContext = createContext(null)

export function AdminReservasProvider({ children }) {
  const [reservas, setReservas] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const q = query(collection(db, 'reservas'), orderBy('creado', 'desc'))
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setReservas(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (err) => {
        console.error('Error al cargar las reservas:', err)
        setLoading(false)
      }
    )
    return unsubscribe
  }, [])

  const value = useMemo(
    () => ({
      reservas,
      loading,
      getReserva: (id) => reservas.find((r) => r.id === id),
      actualizarEstado: async (id, estado) => {
        const reserva = reservas.find((r) => r.id === id)
        await updateDoc(doc(db, 'reservas', id), { estado })
        // Cancelar libera la lancha para que otro grupo pueda ocupar ese cupo.
        if (estado === 'cancelada' && reserva && reserva.estado !== 'cancelada') {
          await liberarOcupacion({ fecha: reserva.fecha, tourId: reserva.tourId, personas: reserva.personas })
        }
      },
      // Reserva manual creada desde el admin (walk-in / por teléfono): no
      // tiene uid porque no está asociada a una cuenta de cliente.
      agregarReserva: async (datos) => {
        const ref = await addDoc(collection(db, 'reservas'), {
          uid: null,
          ...datos,
          creado: serverTimestamp(),
        })
        return ref.id
      },
    }),
    [reservas, loading]
  )

  return <AdminReservasContext.Provider value={value}>{children}</AdminReservasContext.Provider>
}

export function useAdminReservas() {
  const ctx = useContext(AdminReservasContext)
  if (!ctx) {
    throw new Error('useAdminReservas debe usarse dentro de <AdminReservasProvider>')
  }
  return ctx
}
