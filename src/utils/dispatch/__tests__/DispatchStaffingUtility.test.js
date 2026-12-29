import { expect, it } from 'vitest'

import { staffingRows, staffingStandings, staffingSummary } from '../DispatchStaffingUtility'

const plants = [{ plant_code: '401', plant_name: 'Longhorn' }]
const day = (number, needed, used = needed) => ({
    day: `2026-12-${String(number).padStart(2, '0')}`,
    loads: 10,
    needed,
    own: 6,
    plant_code: '401',
    used,
    yards: null
})
const since = (start) => ({ end: '2026-12-31', recentStart: '2026-12-01', start })
const run = (days) => staffingRows(plants, days, since('2026-12-01'))[0]

it('calls a plant regularly short at one day in three, and only once it has run ten days', () => {
    const quiet = [1, 2, 3, 4, 5, 6].map((number) => day(number, 5))
    const short = [7, 8, 9].map((number) => day(number, 10))
    expect(run([...quiet, ...short]).regularlyShort).toBe(false)
    expect(run([...quiet, ...short, day(10, 9)])).toMatchObject({ regularlyShort: true, shortBy: 4, shortDays: 4 })
    expect(run([...quiet, day(7, 5), ...short]).regularlyShort).toBe(false)
})

it('counts a day as overstaffed from two operators over the need', () => {
    expect(run([day(1, 5, 6), day(2, 5, 7)]).extraDays).toBe(1)
})

it('judges regularly short on every day given while the figures cover only the period', () => {
    const days = Array.from({ length: 12 }, (_, index) => day(index + 1, 9))
    const rows = staffingRows(plants, days, since('2026-12-12'))
    expect(rows[0]).toMatchObject({ daysRun: 1, regularlyShort: true })
    expect(staffingSummary(rows)).toMatchObject({ needed: 9, plantDays: 1, shortDays: 1, used: 9 })
})

it('lists the plants that ran by how often they were short, in the band that share puts them in', () => {
    const at = (code, days) => days.map((entry) => ({ ...entry, plant_code: code }))
    const rows = staffingRows(
        ['401', '402', '403', '405'].map((code) => ({ plant_code: code })),
        [
            ...at('401', [day(1, 5), day(2, 5)]),
            ...at('402', [day(1, 8), day(2, 5), day(3, 5)]),
            ...at('403', [day(1, 8), day(2, 5), day(3, 5), day(4, 5)])
        ],
        since('2026-12-01')
    )
    expect(staffingStandings(rows).map(({ band, code }) => [code, band])).toEqual([
        ['402', 'often'],
        ['403', 'some'],
        ['401', 'never']
    ])
})

it('leaves days after the period out of its figures and out of regularly short', () => {
    const days = Array.from({ length: 12 }, (_, index) => day(index + 1, index < 6 ? 5 : 9))
    const [row] = staffingRows(plants, days, { end: '2026-12-06', recentStart: '2026-12-01', start: '2026-12-01' })
    expect(row).toMatchObject({ daysRun: 6, regularlyShort: false, shortDays: 0 })
    expect(row.recentDays).toHaveLength(6)
})
