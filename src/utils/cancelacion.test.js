import { describe, it, expect } from 'vitest'
import { mensajeCancelacion } from './cancelacion.js'

describe('mensajeCancelacion', () => {
  it('devuelve mensaje de pago rechazado sin mencionar reembolso', () => {
    const msg = mensajeCancelacion({
      tourNombre: 'Tour Isla Damas',
      fecha: '2026-07-10',
      motivo: 'pago_rechazado',
    })
    expect(msg).toContain('no pudo ser validado')
    expect(msg).toContain('Tour Isla Damas')
  })

  it('devuelve mensaje simple si el estado anterior no era pagado ni comprobante_pendiente', () => {
    const msg = mensajeCancelacion({
      tourNombre: 'Tour Isla Damas',
      fecha: '2026-07-10',
      estadoAnterior: 'pendiente',
    })
    expect(msg).toBe('Tu reserva para "Tour Isla Damas" (2026-07-10) fue cancelada.')
  })

  it('calcula el monto correcto con 100% de reembolso', () => {
    const msg = mensajeCancelacion({
      tourNombre: 'Tour Isla Damas',
      fecha: '2026-07-10',
      estadoAnterior: 'pagado',
      reembolsoPorcentaje: 100,
      total: 80,
    })
    expect(msg).toContain('100%')
    expect(msg).toContain('$80.00')
  })

  it('calcula el monto correcto con 50% de reembolso', () => {
    const msg = mensajeCancelacion({
      tourNombre: 'Tour Isla Damas',
      fecha: '2026-07-10',
      estadoAnterior: 'comprobante_pendiente',
      reembolsoPorcentaje: 50,
      total: 80,
    })
    expect(msg).toContain('50%')
    expect(msg).toContain('$40.00')
  })

  it('indica que no corresponde reembolso si el porcentaje es 0', () => {
    const msg = mensajeCancelacion({
      tourNombre: 'Tour Isla Damas',
      fecha: '2026-07-10',
      estadoAnterior: 'pagado',
      reembolsoPorcentaje: 0,
      total: 80,
    })
    expect(msg).toContain('no corresponde reembolso')
  })
})