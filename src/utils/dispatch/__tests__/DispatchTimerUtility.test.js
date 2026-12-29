import { expect, it } from 'vitest'

import { isShutDownForDay } from '../DispatchTimerUtility'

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

it('goes by trucks alone after close, and starts the next day clear', () => {
    const closed = { aujs_status: 'closed', aujs_yards_at: '2026-01-05T22:59:00Z' }
    expect(isShutDownForDay(feedAt(EVENING, closed), '404', false, EVENING)).toBe(true)
    expect(isShutDownForDay(feedAt(EVENING, closed), '404', true, EVENING)).toBe(false)
    expect(isShutDownForDay(feedAt(NEXT_MORNING, closed), '403', false, NEXT_MORNING)).toBe(false)
})
