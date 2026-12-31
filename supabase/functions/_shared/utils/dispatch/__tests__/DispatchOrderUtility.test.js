import { expect, it } from 'vitest'

import { dayOrders, isTestOrder, yardsByPlant } from '../DispatchOrderUtility.ts'

const NOON = new Date('2026-01-05T18:00:00Z')
const order = (id, fields) => ({
    customer: 'Acme Concrete',
    id,
    notes: '',
    ordered: 10,
    plant: '403',
    shipped: 0,
    status: 'W',
    ...fields
})
const yards = (orders, loads = []) => yardsByPlant(dayOrders({ loads, orders }, NOON))

it('leaves test orders, quotes and placeholders out of the yards left', () => {
    expect(
        yards([
            order(1, { customer: 'COD TEST' }),
            order(2, { customer: 'QUOTE HOMEOWNER' }),
            order(3, { notes: 'QUOTE ONLY, DO NOT SHIP' }),
            order(4, { notes: 'UNCONFIRMED; CHUTE | QUOTE' }),
            order(5, { ordered: 1 }),
            order(6, { ordered: 25, plant: '468' })
        ])
    ).toEqual({ 468: { remaining: 25, total: 25 } })
})

it('still counts a real order that names its quote, and a small one that has shipped', () => {
    expect(isTestOrder(order(1, { notes: 'CONFIRMED; CHUTE | PRICED PER QUOTE 1184' }))).toBe(false)
    const loads = [{ customer: 'Acme Concrete', orderId: 2, plant: '403', quantity: 0.5, status: 'P' }]
    expect(yards([order(2, { ordered: 1, shipped: 0.5, status: 'in_progress' })], loads)).toEqual({
        403: { remaining: 0.5, total: 1 }
    })
})
