import { describe, expect, it } from 'vitest'

import { lastLoadTimes, leftWithoutLoad, settledLeg } from '../DispatchRotationUtility.ts'

const at = (time) => `2026-01-05T${time}:00-06:00`
const NOW = new Date(at('14:00'))
const stay = (from, to, startedBy = 'arrived') => ({
    ended_at: to && at(to),
    samsara_id: '1',
    started_at: at(from),
    started_by: startedBy
})
const left = (stays, ticket, { name = 'BAY26', readAt = '13:59' } = {}) => {
    const trucks = { 7: at('08:00'), ...(ticket && { 26: at(ticket) }) }
    return leftWithoutLoad(name, stays, lastLoadTimes({ 405: { trucks } }, null, NOW), at(readAt), NOW)
}

describe('leftWithoutLoad', () => {
    it('keeps a truck that left with the load it came for', () => {
        expect(left([stay('11:00', '11:30')], '11:05')).toBe(false)
        expect(left([stay('11:00', '11:30')], '10:50')).toBe(false)
    })

    it('keeps a truck ticketed well before it came in, on its first trip or a later one', () => {
        expect(left([stay('11:20', '12:11')], '08:45')).toBe(false)
        expect(left([stay('11:20', '12:11'), stay('08:00', '08:30')], '11:05')).toBe(false)
    })

    it('takes out a truck that came back from its last load and left with no new ticket', () => {
        expect(left([stay('12:45', '13:00'), stay('09:00', '09:30')], '09:05')).toBe(true)
    })

    it('takes out a truck that left a yard with no ticket all day', () => {
        expect(left([stay('12:45', '13:00')], null)).toBe(true)
    })

    it('keeps a loaded truck that restarted or stepped over the edge of the yard before leaving', () => {
        expect(left([stay('12:00', '12:10', 'engine_on'), stay('11:00', '11:20')], '11:05')).toBe(false)
        expect(left([stay('11:35', '11:40'), stay('11:00', '11:30')], '11:05')).toBe(false)
    })

    it('waits for AUJS to be read after the truck left', () => {
        expect(left([stay('13:30', '13:57')], '09:05')).toBe(false)
    })

    it('keeps a truck whose time in the yard is not known', () => {
        expect(left([], '09:05')).toBe(false)
    })

    it('matches West Texas trucks that Samsara writes with a leading 9', () => {
        const times = lastLoadTimes({ 14115: { trucks: { 5478: at('11:05') } } }, null, NOW)
        expect(leftWithoutLoad('VUL95478', [stay('11:00', '11:30')], times, at('13:59'), NOW)).toBe(false)
    })
})

describe('settledLeg', () => {
    const loads = lastLoadTimes({ 405: { trucks: { 7: at('13:30'), 8: at('11:00') } } }, null, NOW)
    const leg = (name, { from = '405', saved = null, stays = [], times = loads } = {}) =>
        settledLeg({ last_plant_code: from, road_leg: saved, truck_name: name }, stays, times, at('13:59'), NOW)

    it('tells the way of a truck nobody saw leave by its last ticket', () => {
        expect(leg('BAY7')).toBe('to_job')
        expect(leg('BAY8')).toBe('to_plant')
        expect(leg('BAY9')).toBe('empty')
        expect(leg('BAY9', { from: null })).toBe('to_plant')
        expect(leg('BAY9', { times: new Map() })).toBe(null)
    })

    it('turns a truck it only took to be headed out back once its ticket is old', () => {
        expect(leg('BAY8', { saved: 'to_job' })).toBe('to_plant')
        expect(leg('BAY8', { saved: 'to_job', stays: [stay('08:00', '08:30')] })).toBe('to_plant')
    })

    it('keeps the way of a truck it saw leave', () => {
        expect(leg('BAY8', { saved: 'to_job', stays: [stay('10:50', '11:20')] })).toBe('to_job')
        expect(leg('BAY8', { saved: 'to_job', stays: [stay('13:40', null)] })).toBe('to_job')
        expect(leg('BAY7', { saved: 'to_plant' })).toBe('to_plant')
    })
})
