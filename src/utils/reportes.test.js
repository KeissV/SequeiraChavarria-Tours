import { describe, it, expect } from 'vitest'
import { montoRealDeReserva, formatMes, filtrarPorMesYTour } from './reportes.js'

describe('montoRealDeReserva', () => {
  it('devuelve el total completo si la reserva está pagada', () => {
    const reserva = { estado: 'pagado', total: 120 }
    expect(montoRealDeReserva(reserva)).toBe(120)
  })

  it('devuelve el monto retenido si estaba pagada y luego se canceló', () => {
    const reserva = { estado: 'cancelada', estadoAntesDeCancelar: 'pagado', montoRetenido: 60, total: 120 }
    expect(montoRealDeReserva(reserva)).toBe(60)
  })

  it('devuelve 0 si se cancela pero nunca llegó a estar pagada', () => {
    const reserva = { estado: 'cancelada', estadoAntesDeCancelar: 'pendiente', total: 120 }
    expect(montoRealDeReserva(reserva)).toBe(0)
  })

  it('devuelve 0 si está pendiente o en revisión de comprobante', () => {
    expect(montoRealDeReserva({ estado: 'pendiente', total: 120 })).toBe(0)
    expect(montoRealDeReserva({ estado: 'comprobante_pendiente', total: 120 })).toBe(0)
  })

  it('trata "total" o "montoRetenido" ausentes como 0 en vez de NaN', () => {
    expect(montoRealDeReserva({ estado: 'pagado' })).toBe(0)
    expect(montoRealDeReserva({ estado: 'cancelada', estadoAntesDeCancelar: 'pagado' })).toBe(0)
  })
})

describe('formatMes', () => {
  it('devuelve "Todos los meses" si no se pasa mesAno', () => {
    expect(formatMes(null)).toBe('Todos los meses')
    expect(formatMes(undefined)).toBe('Todos los meses')
    expect(formatMes('')).toBe('Todos los meses')
  })

  it('convierte "AAAA-MM" al nombre del mes en español más el año', () => {
    expect(formatMes('2026-07')).toBe('Julio 2026')
    expect(formatMes('2026-01')).toBe('Enero 2026')
    expect(formatMes('2026-12')).toBe('Diciembre 2026')
  })

  it('si el número de mes es inválido, devuelve el valor original como respaldo', () => {
  expect(formatMes('2026-13')).toBe('13 2026')
})
})

describe('filtrarPorMesYTour', () => {
  const reservas = [
    { fecha: '2026-07-10', tourNombre: 'Tour Isla Damas' },
    { fecha: '2026-07-22', tourNombre: 'Tour Catamarán' },
    { fecha: '2026-08-05', tourNombre: 'Tour Isla Damas' },
  ]

  it('devuelve todas las reservas si no se pasa ningún filtro', () => {
    const resultado = filtrarPorMesYTour(reservas, {})
    expect(resultado).toHaveLength(3)
  })

  it('filtra solo por mes cuando no se especifica tour', () => {
    const resultado = filtrarPorMesYTour(reservas, { mesAno: '2026-07' })
    expect(resultado).toHaveLength(2)
    expect(resultado.every((r) => r.fecha.startsWith('2026-07'))).toBe(true)
  })

  it('filtra solo por tour cuando no se especifica mes', () => {
    const resultado = filtrarPorMesYTour(reservas, { tipoTour: 'Tour Isla Damas' })
    expect(resultado).toHaveLength(2)
    expect(resultado.every((r) => r.tourNombre === 'Tour Isla Damas')).toBe(true)
  })

  it('combina mes y tour cuando se pasan ambos', () => {
    const resultado = filtrarPorMesYTour(reservas, { mesAno: '2026-07', tipoTour: 'Tour Isla Damas' })
    expect(resultado).toHaveLength(1)
    expect(resultado[0].fecha).toBe('2026-07-10')
  })

  it('ignora el filtro de tour si viene como "Todos los tours"', () => {
    const resultado = filtrarPorMesYTour(reservas, { mesAno: '2026-07', tipoTour: 'Todos los tours' })
    expect(resultado).toHaveLength(2)
  })

  it('devuelve vacío si ningún registro coincide', () => {
    const resultado = filtrarPorMesYTour(reservas, { mesAno: '2026-01' })
    expect(resultado).toHaveLength(0)
  })
})