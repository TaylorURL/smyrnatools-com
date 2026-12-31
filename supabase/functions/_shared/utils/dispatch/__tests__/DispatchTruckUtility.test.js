import { expect, it } from 'vitest'

import { nextRow } from '../DispatchTruckUtility.ts'

const START = Date.parse('2026-01-05T09:00:00-06:00')
const YARD = '405'

/** Follows one truck through `[minute, plant or null, address, moving]` readings; its way after the last. */
function legAfter(readings, first) {
    let row = first
    for (const [minute, plant, address, isMoving] of readings) {
        const now = new Date(START + minute * 60_000)
        const vehicle = { address, engineOn: true, id: '1', isMoving, locationTime: now.getTime(), name: 'BAY26' }
        row = nextRow({ ...vehicle, placeName: '' }, plant, 'm1', row, now, true)
    }
    return row.road_leg
}
const IN_YARD = [0, YARD, '', false]
const every = (from, to, reading) => Array.from({ length: to - from }, (_, i) => [from + i, ...reading])

it('reads a truck as headed to its job through a red light, and back once it has stood on one', () => {
    const out = [IN_YARD, [1, null, '1 Oak St', true], [2, null, '2 Oak St', false], [4, null, '3 Oak St', true]]
    expect(legAfter(out)).toBe('to_job')
    const poured = [...out, ...every(5, 26, [null, '9 Job Rd', false]), [26, null, '4 Oak St', true]]
    expect(legAfter(poured)).toBe('to_plant')
    expect(legAfter([...poured, [27, null, '5 Oak St', false], [28, null, '6 Oak St', true]])).toBe('to_plant')
    expect(legAfter([...poured, [40, YARD, '', false]])).toBe(null)
    expect(legAfter([...poured, [40, YARD, '', false], [41, null, '1 Oak St', true]])).toBe('to_job')
})

it('counts a job site whose house number jumps around as one stop, and not one down the street', () => {
    const at = (minute, number, moving = false) => [minute, null, `${number} Job Rd, Houston, TX`, moving]
    const out = [IN_YARD, [1, null, '1 Oak St', true]]
    expect(legAfter([...out, at(2, 100), at(4, 104), at(6, 98), at(8, 102), at(11, 99), at(12, 400, true)])).toBe(
        'to_plant'
    )
    expect(legAfter([...out, at(2, 100), at(4, 140), at(6, 180), at(8, 220), at(11, 260), at(12, 400, true)])).toBe(
        'to_job'
    )
})

it('does not count driving a road with no house numbers as a stop', () => {
    const highway = [IN_YARD, [1, null, 'I-45, Conroe, TX', false], ...every(2, 16, [null, 'I-45, Conroe, TX', true])]
    expect(legAfter(highway)).toBe('to_job')
})

it('leaves the way to the tickets for a truck it did not see leave, or lost on its way out', () => {
    expect(legAfter([IN_YARD, [30, null, '1 Oak St', true]])).toBe(null)
    expect(legAfter([IN_YARD, [1, null, '1 Oak St', true], [20, null, '2 Oak St', true]])).toBe(null)
    expect(legAfter([[0, null, '1 Oak St', true]])).toBe(null)
    const poured = [IN_YARD, ...every(1, 12, [null, '9 Job Rd', false]), [12, null, '4 Oak St', true]]
    expect(legAfter([...poured, [40, null, '5 Oak St', true]])).toBe('to_plant')
    expect(legAfter([...poured, [60, null, '5 Oak St', true]])).toBe(null)
})
