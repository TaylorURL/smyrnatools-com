import { expect, it } from 'vitest'

import {
    batchingScore,
    delayedByPlant,
    idleFlash,
    isInternalTransit,
    isShutDownForDay,
    lastTickets,
    queueLoading,
    rotationStage
} from '../DispatchTimerUtility'

const at = (iso) => new Date(iso).getTime()
const NOON = at('2026-01-05T18:00:00Z')
const EVENING = at('2026-01-06T00:00:00Z')
const NEXT_MORNING = at('2026-01-06T11:00:00Z')

function feedAt(now, extra) {
    const sent = new Date(now - 10_000).toISOString()
    return {
        aujs_pushed_at: sent,
        aujs_status: 'live',
        aujs_yards: { 403: { remaining: 0, total: 80 }, 404: { remaining: 25, total: 90 } },
        aujs_yards_at: sent,
        ...extra
    }
}

it('shuts a plant down once nothing is left to load and no truck is running', () => {
    const feed = feedAt(NOON)
    expect(isShutDownForDay(feed, '403', false, NOON)).toBe(true)
    expect(isShutDownForDay(feed, '405', false, NOON)).toBe(true)
    expect(isShutDownForDay(feed, '403', true, NOON)).toBe(false)
    expect(isShutDownForDay(feed, '404', false, NOON)).toBe(false)
})

it('does not shut a plant down because AUJS signed out or stopped sending', () => {
    expect(isShutDownForDay(feedAt(NOON, { aujs_status: 'signed_out' }), '403', false, NOON)).toBe(false)
    expect(isShutDownForDay(feedAt(NOON - 600_000), '403', false, NOON)).toBe(false)
    expect(isShutDownForDay(null, '403', false, NOON)).toBe(false)
})

it('keeps a plant with yards left open after close, and starts the next day clear', () => {
    const closed = { aujs_status: 'closed', aujs_yards_at: '2026-01-05T22:59:00Z' }
    expect(isShutDownForDay(feedAt(EVENING, closed), '403', false, EVENING)).toBe(true)
    expect(isShutDownForDay(feedAt(EVENING, closed), '404', false, EVENING)).toBe(false)
    expect(isShutDownForDay(feedAt(NEXT_MORNING, closed), '403', false, NEXT_MORNING)).toBe(false)
})

it('keeps only the first truck loading at a plant and calls the ones ticketed behind it pre-ticketed', () => {
    const minutesAgo = (n) => new Date(NOON - n * 60_000).toISOString()
    const yardTruck = (name, inYard) => ({ truck_name: name, yard_since: minutesAgo(inYard) })
    // 5101 was ticketed on the way in, so it queues from when it arrived, behind 5102.
    const feed = feedAt(NOON, { aujs_plants: { 403: { trucks: { 5101: minutesAgo(12), 5102: minutesAgo(9) } } } })
    const first = { stage: 'loading', truck: yardTruck('5102', 30) }
    const second = { stage: 'loading', truck: yardTruck('5101', 5) }
    const idle = { stage: 'idle', truck: yardTruck('5103', 40) }
    const stages = (trucks) => queueLoading(trucks, lastTickets(feed, NOON)).map(({ stage }) => stage)

    expect(stages([idle, second, first])).toEqual(['idle', 'ticketed', 'loading'])
    expect(stages([idle, second, { ...first, stage: 'slumping' }])).toEqual(['idle', 'loading', 'slumping'])
    expect(queueLoading([{ ...idle, stage: 'yard' }], null)).toEqual([{ ...idle, stage: 'yard' }])
})

it('scores batching only when enough of the loads could have gone either way', () => {
    expect(batchingScore({ loads: 10, missing: 2, no: 2, yes: 6 })).toEqual({ loads: 8, percent: 75, yes: 6 })
    expect(batchingScore({ loads: 10, missing: 3, no: 0, yes: 7 })).toBeNull()
    expect(batchingScore({ loads: 4, missing: 0, no: 1, yes: 3 })).toBeNull()
    expect(batchingScore({ no: 0, yes: 9 })).toBeNull()
})

it('tells trucks headed to the job, back to the plant and between plants apart', () => {
    const ago = (seconds) => new Date(NOON - seconds * 1000).toISOString()
    const truck = (extra) => ({ active: true, engine_on: true, location_at: ago(20), updated_at: ago(20), ...extra })
    const stage = (extra) => rotationStage(truck(extra), null, NOON)
    expect(stage({ road_leg: 'to_job' })).toBe('toJob')
    expect(stage({ road_leg: 'to_job', site_since: ago(60) })).toBe('toJob')
    expect(stage({ road_leg: 'to_job', site_since: ago(180) })).toBe('site')
    expect(stage({ road_leg: 'to_plant' })).toBe('toPlant')
    expect(stage({ road_leg: null })).toBe('toJob')

    const empty = truck({ active: false, road_leg: 'empty' })
    expect(rotationStage(empty, null, NOON)).toBe(null)
    expect(isInternalTransit(empty, NOON)).toBe(true)
    expect(isInternalTransit({ ...empty, site_since: ago(180) }, NOON)).toBe(false)
    expect(isInternalTransit({ ...empty, engine_on: false }, NOON)).toBe(false)
})

it('lists a delayed truck under the plant whose job it was loaded for, and none that were not loaded', () => {
    const minutesAgo = (n) => new Date(NOON - n * 60_000).toISOString()
    const onSite = (name, minutes, lastPlant = '403') => ({
        active: true,
        last_plant_code: lastPlant,
        location_at: minutesAgo(1),
        site_since: minutesAgo(minutes),
        truck_name: name,
        updated_at: minutesAgo(1)
    })
    const trucks = [
        onSite('TX5101', 70),
        onSite('5102', 90),
        onSite('5103', 30),
        onSite('5104', 80),
        onSite('5105', 300, null),
        onSite('5106', 300, null)
    ]
    // 5104 already holds a ticket for its next load. 5106 has one too, but has not left where it parked.
    const loads = { 5101: minutesAgo(120), 5102: minutesAgo(130), 5103: minutesAgo(60), 5104: minutesAgo(10) }
    const feed = feedAt(NOON, {
        aujs_plants: { 403: { jobs: { 5102: '408' }, trucks: { ...loads, 5106: minutesAgo(20) } } }
    })
    const listed = [...delayedByPlant(trucks, feed, NOON)].map(([code, list]) => [code, list.map((t) => t.truck_name)])
    expect(Object.fromEntries(listed)).toEqual({ 403: ['5104', 'TX5101'], 408: ['5102'] })
})

it('flashes red for a truck idle past the limit at a plant behind, and yellow for either one alone', () => {
    const flash = (stage, minutes, behind) => {
        const truck = { timer_started_at: new Date(NOON - minutes * 60_000).toISOString() }
        return idleFlash([{ stage, truck }], behind, NOON)
    }
    expect(flash('idle', 21, true)).toBe('red')
    expect(flash('idle', 21, false)).toBe('yellow')
    expect(flash('idle', 5, true)).toBe('yellow')
    expect(flash('idle', 5, false)).toBe(null)
    expect(flash('ticketed', 40, true)).toBe(null)
})
