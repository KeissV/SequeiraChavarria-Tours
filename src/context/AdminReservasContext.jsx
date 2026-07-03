import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { addDoc, collection, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from 'firebase/firestore'
import { db } from '../firebase.js'
import { liberarOcupacion } from '../utils/disponibilidad.js'
import { calcularReembolso, mensajeCancelacion, useAutoCancelarVencidas } from '../utils/cancelacion.js'
import { useLimpiarComprobantesViejos, useLimpiarNotificacionesViejas } from '../utils/limpieza.js'

// esto alimenta Panel de Control, Gestión de Reservas y Detalle de Reserva
// del admin. lee de la misma colección "reservas" que llenan Pago.jsx (el
// cliente reservando) y MisReservas.jsx, así que cualquier reserva que haga
// un cliente aparece acá directo, sin nada intermedio
const AdminReservasContext = createContext(null)

// este componente envuelve todo el panel de admin y le da acceso a la lista
// de reservas en tiempo real, más las funciones para cambiar su estado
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

  useAutoCancelarVencidas(reservas)
  useLimpiarComprobantesViejos(reservas)
  useLimpiarNotificacionesViejas()

  const value = useMemo(
    () => ({
      reservas,
      loading,
      getReserva: (id) => reservas.find((r) => r.id === id),
      // opts.motivo: 'pago_rechazado' viene del botón "Rechazar Pago" (el
      // comprobante no se valida, entonces no hay plata real que devolver) —
      // eso es distinto de una cancelación normal, donde si ya estaba pagada
      // sí toca calcular el reembolso según la anticipación
      actualizarEstado: async (id, estado, opts = {}) => {
        const reserva = reservas.find((r) => r.id === id)
        const estadoAnterior = reserva?.estado
        const cambios = { estado }
        if (estado === 'cancelada' && estadoAnterior !== 'cancelada' && reserva) {
          cambios.canceladoEn = serverTimestamp()
          cambios.estadoAntesDeCancelar = estadoAnterior ?? null
          if (opts.motivo === 'pago_rechazado') {
            cambios.motivoCancelacion = 'pago_rechazado'
          } else if (estadoAnterior === 'pagado' || estadoAnterior === 'comprobante_pendiente') {
            // solo hay plata que devolver (o quedarme) si ya se había
            // aprobado el pago, o si el cliente subió comprobante aunque
            // nadie lo haya revisado — probablemente sí transfirió, así
            // que toca verificarlo antes de decidir el reembolso
            const { horas, porcentaje } = calcularReembolso(reserva.fecha, reserva.horario)
            cambios.anticipacionCancelacionHoras = horas == null ? null : Math.round(horas)
            cambios.reembolsoPorcentaje = porcentaje
            cambios.montoRetenido = Number(reserva.total || 0) * (1 - porcentaje / 100)
          }
        }
        await updateDoc(doc(db, 'reservas', id), cambios)
        // al cancelar se libera la lancha, para que otro grupo pueda tomar ese cupo
        if (estado === 'cancelada' && estadoAnterior !== 'cancelada') {
          await liberarOcupacion({ fecha: reserva.fecha, tourId: reserva.tourId, personas: reserva.personas })
        }
        // no tengo correo ni push sin un backend propio, así que el cliente se
        // entera de que su pago fue aprobado o rechazado por la campana de
        // notificaciones (ver context/NotificacionesContext.jsx). las
        // reservas manuales que yo mismo creo no tienen uid, así que ahí no aplica
        if (reserva?.uid && estadoAnterior !== estado && (estado === 'pagado' || estado === 'cancelada')) {
          await addDoc(collection(db, 'notificaciones'), {
            uid: reserva.uid,
            reservaId: id,
            leida: false,
            tipo: estado === 'pagado' ? 'pago_confirmado' : 'cancelacion',
            mensaje:
              estado === 'pagado'
                ? `Tu pago para "${reserva.tourNombre}" (${reserva.fecha}) fue confirmado. ¡Tu reserva está lista!`
                : mensajeCancelacion({
                    tourNombre: reserva.tourNombre,
                    fecha: reserva.fecha,
                    motivo: opts.motivo,
                    estadoAnterior,
                    reembolsoPorcentaje: cambios.reembolsoPorcentaje,
                    total: reserva.total,
                  }),
            creado: serverTimestamp(),
          })
        }
      },
      // reserva manual que hago yo (cliente que llama o llega directo): no
      // tiene uid porque no está ligada a ninguna cuenta
      agregarReserva: async (datos) => {
        const ref = await addDoc(collection(db, 'reservas'), {
          uid: null,
          ...datos,
          creado: serverTimestamp(),
        })
        return ref.id
      },
      // para llevar el control de a quién ya le devolví la plata y a quién
      // todavía le debo, después de una cancelación con reembolso
      marcarReembolsoProcesado: (id) =>
        updateDoc(doc(db, 'reservas', id), { reembolsoProcesado: true, reembolsoProcesadoEn: serverTimestamp() }),
    }),
    [reservas, loading]
  )

  return <AdminReservasContext.Provider value={value}>{children}</AdminReservasContext.Provider>
}

// hook chiquito para no tener que importar useContext + AdminReservasContext
// en cada pantalla del admin que necesite las reservas
export function useAdminReservas() {
  const ctx = useContext(AdminReservasContext)
  if (!ctx) {
    throw new Error('useAdminReservas debe usarse dentro de <AdminReservasProvider>')
  }
  return ctx
}
