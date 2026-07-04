import { describe, it, expect } from 'vitest' // o 'jest'
import { calcularCupoRestante, CUPO_POR_LANCHA } from './disponibilidad.js'

describe('calcularCupoRestante', () => {
  it('devuelve cupo completo si no hay lanchas ocupadas', () => {
    const lanchas = [
      { tourId: null, personas: 0, horario: null },
      { tourId: null, personas: 0, horario: null },
    ]
    expect(calcularCupoRestante(lanchas, 'tour-1')).toBe(CUPO_POR_LANCHA)
  })

  it('devuelve el espacio restante si el tour ya tiene lancha propia y no hay otra libre', () => {
    const lanchas = [
      { tourId: 'tour-1', personas: 10, horario: '9am' },
      { tourId: 'tour-2', personas: 15, horario: '10am' },
    ]
    // ambas lanchas ocupadas (2 de 2 activas) -> no hay libre
    // pero tour-1 tiene 5 espacios propios (15 - 10)
    expect(calcularCupoRestante(lanchas, 'tour-1', 2)).toBe(5)
  })

  it('devuelve cupo completo si hay lancha libre aunque el tour no tenga espacio propio', () => {
    const lanchas = [
      { tourId: 'tour-1', personas: 15, horario: '9am' },
      { tourId: null, personas: 0, horario: null },
    ]
    expect(calcularCupoRestante(lanchas, 'tour-1', 2)).toBe(CUPO_POR_LANCHA)
  })

  it('devuelve 0 si el tour no tiene lancha propia y no hay ninguna libre', () => {
    const lanchas = [
      { tourId: 'tour-1', personas: 15, horario: '9am' },
      { tourId: 'tour-2', personas: 15, horario: '10am' },
    ]
    expect(calcularCupoRestante(lanchas, 'tour-3', 2)).toBe(0)
  })
})

import { calcularCupoRestante, leerLanchas, CUPO_POR_LANCHA } from './disponibilidad.js'

describe('leerLanchas', () => {
  it('devuelve dos lanchas vacías si no hay documento (data es undefined)', () => {
    const [lancha1, lancha2] = leerLanchas(undefined)
    expect(lancha1).toEqual({ tourId: null, personas: 0, horario: null })
    expect(lancha2).toEqual({ tourId: null, personas: 0, horario: null })
  })

  it('devuelve las lanchas guardadas si el documento ya existe con ambas', () => {
    const data = {
      lancha1: { tourId: 'tour-1', personas: 5, horario: '9am' },
      lancha2: { tourId: 'tour-2', personas: 8, horario: '10am' },
    }
    const [lancha1, lancha2] = leerLanchas(data)
    expect(lancha1).toEqual({ tourId: 'tour-1', personas: 5, horario: '9am' })
    expect(lancha2).toEqual({ tourId: 'tour-2', personas: 8, horario: '10am' })
  })

  it('devuelve lancha2 vacía si el documento solo tiene lancha1 guardada', () => {
    const data = { lancha1: { tourId: 'tour-1', personas: 5, horario: '9am' } }
    const [lancha1, lancha2] = leerLanchas(data)
    expect(lancha1).toEqual({ tourId: 'tour-1', personas: 5, horario: '9am' })
    expect(lancha2).toEqual({ tourId: null, personas: 0, horario: null })
  })

  it('devuelve un array de exactamente 2 lanchas', () => {
    const [lancha1, lancha2] = leerLanchas({})
    expect([lancha1, lancha2]).toHaveLength(2)
  })
})