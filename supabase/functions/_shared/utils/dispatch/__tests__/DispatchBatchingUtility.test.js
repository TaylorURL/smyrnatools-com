import { describe, expect, it } from 'vitest'

import { LOADING_SPOTS } from '../../../constants/dispatch/LoadingSpotConstants.ts'
import { finishedByTruck } from '../DispatchLoadUtility.ts'
import { batchingByPlant, mergeLoads, spotStayChanges, spotUnder, ticketedLoads } from '../DispatchBatchingUtility.ts'

const at = (time) => new Date(`2026-01-05T${time.length === 5 ? `${time}:00` : time}-06:00`).toISOString()
const load = (truck, ticketed, finished, side = '14001', plant = '401') => ({
    finished_at: finished && at(finished),
    plant_code: plant,
    ship_date: '2026-01-05',
    side,
    ticketed_at: at(ticketed),
    truck
})
const stay = (truck, from, to, spot = '14001', seen = true) => ({
    arrival_seen: seen,
    last_at: at(to),
    spot,
    started_at: at(from),
    truck
})
const vehicle = (latitude, longitude) => ({
    id: '1',
    latitude,
    locationTime: Date.parse(at('08:00')),
    longitude,
    name: 'TX8504'
})

describe('batchingByPlant', () => {
    it('matches the Plant Load Time Report on real loads from Longhorn', () => {
        const loads = [
            load('8504', '06:31', '06:39'), // pulled under in the ticket's own minute: too close to tell, so pre-loaded
            load('8005', '06:58', '07:13'), // ticketed before the truck ahead finished
            load('8504', '09:01', '09:05'), // already under the plant
            load('8017', '10:02', '10:09'), // pulled under after the ticket, nobody ahead
            load('8552', '13:27', '13:34') // 64 seconds after the ticket's minute began: the same
        ]
        loads.push(load('8069', '06:55', '07:03'))
        const stays = [
            stay('8504', '06:31:25', '06:40:00'),
            stay('8069', '06:55:41', '07:03:20'),
            stay('8005', '07:03:28', '07:13:20'),
            stay('8504', '08:59:04', '09:05:30'),
            stay('8017', '10:06:10', '10:09:30'),
            stay('8552', '13:28:04', '13:34:30')
        ]
        expect(batchingByPlant(loads, stays)).toEqual({
            401: {
                fastBatched: { loads: 6, missing: 0, no: 5, yes: 1 },
                preLoaded: { loads: 6, missing: 0, no: 1, yes: 5 }
            }
        })
    })

    it('judges each side of Baytown on its own and counts both as one plant', () => {
        const loads = [
            load('1', '08:00', '08:10', '14003', '403'),
            load('2', '08:05', '08:12', '14004', '403') // the truck ahead was on the other side
        ]
        const stays = [stay('1', '07:58', '08:10', '14003'), stay('2', '08:03', '08:12', '14004')]
        expect(batchingByPlant(loads, stays)[403]).toEqual({
            fastBatched: { loads: 2, missing: 0, no: 2, yes: 0 },
            preLoaded: { loads: 2, missing: 0, no: 2, yes: 0 }
        })
    })

    const preLoadedOf = (loads, stays, plant) => batchingByPlant(loads, stays)[plant].preLoaded

    it('finds the stay when AUJS finishes a load long after the truck drove off', () => {
        expect(preLoadedOf([load('1', '08:00', '08:25')], [stay('1', '08:05', '08:14')], 401)).toMatchObject({
            no: 0,
            yes: 1
        })
    })

    it('counts a truck waiting right behind the one loading as pulled in once that one leaves', () => {
        const loads = [load('1', '07:40', '08:01'), load('2', '08:01', '08:12')]
        const stays = [stay('1', '07:45', '08:03'), stay('2', '07:59', '08:12')]
        expect(preLoadedOf(loads, stays, 401)).toMatchObject({ no: 0, yes: 2 })
        const conroe = [load('1', '07:40', '08:01', '14008B', '408'), load('2', '08:01', '08:12', '14008', '408')]
        const shared = stays.map((s) => ({ ...s, spot: '14008' }))
        expect(preLoadedOf(conroe, shared, 408)).toMatchObject({ no: 1, yes: 1 })
    })

    it('looks at the other side of Baytown when the truck never stood at its own', () => {
        const loads = [load('1', '08:00', '08:12', '14004', '403')]
        expect(preLoadedOf(loads, [stay('1', '08:04', '08:12', '14003')], 403)).toMatchObject({ no: 0, yes: 1 })
    })

    it('counts a yes told without the times a no would have needed as missing them', () => {
        const loads = [load('1', '07:00', null), load('2', '08:00', '08:20'), load('3', '08:11', '08:32')]
        expect(batchingByPlant(loads, [])[401]).toEqual({
            fastBatched: { loads: 3, missing: 2, no: 0, yes: 1 },
            preLoaded: { loads: 3, missing: 3, no: 0, yes: 1 }
        })
    })

    it('leaves out loads from before the live feed starts, when no finish time could come in', () => {
        const loads = [load('1', '05:00', null), load('2', '05:30', null), load('3', '07:00', '07:10')]
        expect(batchingByPlant(loads, [])[401].fastBatched).toEqual({ loads: 1, missing: 1, no: 0, yes: 0 })
    })

    it('gives no pre-loading at a plant with no known loading spot', () => {
        expect(batchingByPlant([load('1', '08:00', '08:10', '14099', '499')], [])[499].preLoaded).toBeNull()
    })

    it('does not guess when a load ahead has no finish time, or the arrival was missed', () => {
        const loads = [load('1', '08:00', null), load('2', '08:05', '08:20')]
        expect(batchingByPlant(loads, [stay('2', '08:10', '08:20', '14001', false)])[401]).toEqual({
            fastBatched: { loads: 2, missing: 2, no: 0, yes: 0 },
            preLoaded: { loads: 2, missing: 2, no: 0, yes: 0 }
        })
    })
})

describe('finishedByTruck', () => {
    it('leaves out a truck whose time is only when it left the plant', () => {
        const loaded = { BAY26: at('08:09'), TX8091: at('08:20') }
        expect(finishedByTruck({ loaded, loadedGuessed: ['TX8091'] })).toEqual({ 26: at('08:09') })
        expect(finishedByTruck({ loaded })).toEqual({ 26: at('08:09'), 8091: at('08:20') })
    })
})

describe('mergeLoads', () => {
    it('keeps one load when AUJS drops the seconds from its ticket time', () => {
        const reading = (iso) => ({ tickets: [{ orderId: 1, plant: '14001 - LONGHORN', trucks: { TX8505: iso } }] })
        const codes = new Map([['14001', '401']])
        const now = new Date(at('09:00'))
        const first = ticketedLoads(reading(at('08:35:54')), codes, now)
        expect(mergeLoads(first, ticketedLoads(reading(at('08:35')), codes, now), {}).changed).toEqual([])
        const twice = [load('8505', '08:35', null), load('8505', '08:35:54', '08:44')]
        expect(mergeLoads(twice, [], {}).loads).toEqual([twice[1]])
    })

    it("gives a finish time to the truck's last ticket before it, and keeps the earliest", () => {
        const saved = [load('26', '08:00', '08:08')]
        const { changed } = mergeLoads(saved, [load('26', '10:00', null)], { BAY26: at('10:09') })
        expect(changed).toEqual([load('26', '10:00', '10:09')])
        expect(mergeLoads(changed, [], { BAY26: at('10:21') }).changed).toEqual([])
    })
})

describe('loading spots', () => {
    it('takes a truck on the spot as under the plant, and one waiting 35 m away as not', () => {
        const [{ latitude, longitude }] = LOADING_SPOTS
        expect(spotUnder(vehicle(latitude + 0.00009, longitude))).toBe('14001')
        expect(spotUnder(vehicle(latitude + 0.00032, longitude))).toBeNull()
    })

    it('takes either side of Conroe as one spot, and the two sides of Baytown apart', () => {
        expect(spotUnder(vehicle(30.30775, -95.47768))).toBe('14008')
        expect(spotUnder(vehicle(30.30767, -95.47759))).toBe('14008')
        expect(spotUnder(vehicle(29.76394, -94.92068))).toBe('14003')
        expect(spotUnder(vehicle(29.76417, -94.9207))).toBe('14004')
    })

    it('carries a stay over a short drift and starts a new one after a longer gap', () => {
        const [{ latitude, longitude }] = LOADING_SPOTS
        const seen = new Set(['1'])
        const next = (last) =>
            spotStayChanges([vehicle(latitude, longitude)], [stay('8504', '07:50', last)], seen, new Date(at('08:00')))
        expect(next('07:59')).toEqual([stay('8504', '07:50', '08:00')])
        expect(next('07:55')).toEqual([stay('8504', '08:00', '08:00')])
    })
})
