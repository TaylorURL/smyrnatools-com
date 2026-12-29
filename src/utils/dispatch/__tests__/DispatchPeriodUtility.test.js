import { expect, it } from 'vitest'

import { dispatchWindow } from '../DispatchPeriodUtility'
import { centralDayStart } from '../DispatchTimerUtility'

const at = (start, end) => dispatchWindow({ end, start }, '2026-12-17', '2027-02-10')

it('keeps a period between the first day kept and today', () => {
    expect(at(null, null)).toMatchObject({ cutShort: true, end: '2027-02-10', isLive: true, start: '2026-12-17' })
    expect(at('2027-02-01', '2027-02-28')).toMatchObject({ cutShort: false, end: '2027-02-10', start: '2027-02-01' })
    expect(at('2026-12-01', '2026-12-31')).toMatchObject({ cutShort: true, hasHistory: true, isLive: false })
})

it('tells a period before anything was kept from an empty one', () => {
    expect(at('2026-11-01', '2026-12-16')).toMatchObject({ cutShort: false, hasHistory: false })
    expect(at('2026-12-17', '2026-12-17')).toMatchObject({ cutShort: false, hasHistory: true })
})

it('reads the days up to the end of the period, not up to today', () => {
    expect(at('2027-01-31', '2027-01-31')).toMatchObject({
        recentLabel: '30 days to Jan 31',
        recentStart: '2027-01-02'
    })
})

it('starts a plant day at Central midnight on both sides of a clock change', () => {
    const starts = ['2027-01-05', '2027-03-14', '2027-03-15', '2027-11-07', '2027-11-08']
    expect(starts.map((day) => centralDayStart(day).toISOString().slice(11, 16))).toEqual([
        '06:00',
        '06:00',
        '05:00',
        '05:00',
        '06:00'
    ])
})
