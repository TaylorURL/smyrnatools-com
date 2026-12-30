import { expect, it } from 'vitest'

import { loadsByPlant, ticketTimesByPlant } from '../DispatchLoadUtility.ts'

const at = (time) => new Date(`2026-01-05T${time}:00-06:00`).toISOString()
const plants = new Map([['14006', '406']])
const order = (orderId, trucks, times) => ({
    first: at('03:05'),
    last: at('05:01'),
    loads: 3,
    customer: 'Sample Builders',
    orderId,
    plant: '14006 - WINFIELD',
    trucks,
    yards: 30,
    ...(times && { times })
})

it('keeps every load a truck made before the first reading of the day', () => {
    const body = {
        tickets: [
            order(1, { TX8031: at('05:01') }, { TX8031: [at('05:01'), at('03:05')] }),
            order(2, { TX8031: at('04:00') }, { TX8031: [at('04:00')] }),
            { ...order(3, {}, {}), plant: '99999 - ELSEWHERE' }
        ]
    }
    expect(ticketTimesByPlant(body, plants)).toEqual({ 406: { 8031: [at('03:05'), at('04:00'), at('05:01')] } })
    expect(loadsByPlant(body, plants)).toMatchObject({ 406: { loads: 6, trucks: { 8031: at('05:01') }, yards: 60 } })
})

it("falls back to each truck's last ticket on an order when the extension sends no times", () => {
    const body = { tickets: [order(1, { 8031: at('05:01') }), order(2, { 8031: at('04:00') })] }
    expect(ticketTimesByPlant(body, plants)).toEqual({ 406: { 8031: [at('04:00'), at('05:01')] } })
})

it("names the plant that has a truck's last job when another plant loaded it", () => {
    const both = new Map([...plants, ['14008', '408']])
    const body = {
        orders: [
            { customer: 'Sample Builders', id: 1, plant: '408' },
            { customer: 'Sample Builders', id: 2, plant: '406' }
        ],
        tickets: [
            order(1, { 8031: at('05:01'), 8032: at('04:00') }),
            order(2, { 8031: at('04:00'), 8032: at('05:01') })
        ]
    }
    expect(loadsByPlant(body, both)['406'].jobs).toEqual({ 8031: '408' })
})
