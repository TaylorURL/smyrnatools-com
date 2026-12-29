import { describe, expect, it } from 'vitest'

import { needsSave } from '../DispatchSaveUtility.ts'
import { nextRow } from '../DispatchTruckUtility.ts'

const NOW = new Date('2026-01-05T14:00:00-06:00')
const ago = (seconds) => new Date(NOW.getTime() - seconds * 1000)
/** A time as the database gives it back. */
const saved = (date) => date.toISOString().replace('Z', '+00:00')
const row = (changes = {}) => ({
    active: true,
    engine_off_since: null,
    engine_on: true,
    in_yard: true,
    is_moving: false,
    last_plant_code: '405',
    location_at: saved(ago(30)),
    location_label: '1 Main St',
    mixer_id: 'm1',
    place_name: 'RMX_TX_14005_Bay',
    plant_code: '405',
    samsara_id: '1',
    shut_off_at: null,
    site_address: null,
    site_since: null,
    timer_started_at: saved(ago(600)),
    truck_name: 'BAY26',
    updated_at: saved(ago(10)),
    yard_since: saved(ago(600)),
    ...changes
})
const next = (changes = {}) =>
    row({
        location_at: ago(30).toISOString(),
        timer_started_at: ago(600).toISOString(),
        updated_at: NOW.toISOString(),
        yard_since: ago(600).toISOString(),
        ...changes
    })

describe('needsSave', () => {
    it('leaves out a truck with nothing new, though its times are written differently', () => {
        expect(needsSave(row(), next(), NOW)).toBe(false)
    })

    it('saves a new truck and any truck with something changed', () => {
        expect(needsSave(undefined, next(), NOW)).toBe(true)
        expect(needsSave(row(), next({ active: false }), NOW)).toBe(true)
        expect(needsSave(row(), next({ is_moving: true }), NOW)).toBe(true)
        expect(needsSave(row(), next({ location_at: ago(5).toISOString() }), NOW)).toBe(true)
        expect(needsSave(row(), next({ timer_started_at: null }), NOW)).toBe(true)
    })

    it('saves an unchanged truck every 5 minutes and on a new day', () => {
        expect(needsSave(row({ updated_at: saved(ago(299)) }), next(), NOW)).toBe(false)
        expect(needsSave(row({ updated_at: saved(ago(300)) }), next(), NOW)).toBe(true)
        const midnight = new Date('2026-01-06T00:00:05-06:00')
        expect(needsSave(row({ updated_at: '2026-01-06T05:59:55+00:00' }), next(), midnight)).toBe(true)
    })

    it('saves a truck once as it passes 10 minutes of silence', () => {
        const silent = { active: false, location_at: ago(600).toISOString() }
        expect(needsSave(row(silent), next(silent), NOW)).toBe(true)
        const longer = { active: false, location_at: ago(700).toISOString() }
        expect(needsSave(row(longer), next(longer), NOW)).toBe(false)
    })

    it('covers every column a reading can change', () => {
        const vehicle = { address: '', engineOn: true, id: '1', isMoving: false, locationTime: null, name: 'BAY26' }
        const reading = nextRow({ ...vehicle, placeName: '' }, null, 'm1', undefined, NOW, true)
        const base = row()
        for (const key of Object.keys(reading)) {
            if (['samsara_id', 'updated_at'].includes(key)) continue
            const value = /_at$|_since$/.test(key) ? ago(77).toISOString() : 'changed'
            expect(needsSave(base, next({ [key]: value }), NOW), key).toBe(true)
        }
    })
})
