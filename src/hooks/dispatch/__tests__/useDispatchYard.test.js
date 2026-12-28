import { act, renderHook, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'

import useDispatchYard from '../useDispatchYard'

const FEED = { aujs_plants: { 403: { loads: 2 } }, id: 1, last_push_at: '2026-01-05T18:00:00Z' }

const handlers = {}
vi.mock('../../../services/database/DatabaseService', () => {
    const channel = {
        on: (_type, { table }, handler) => {
            handlers[table] = handler
            return channel
        }
    }
    const result = (table) => Promise.resolve({ data: table === 'dispatch_feed' ? FEED : [], error: null })
    return {
        Database: {
            from: (table) => ({
                select: () => Object.assign(result(table), { eq: () => ({ maybeSingle: () => result(table) }) })
            }),
            removeChannel: () => {}
        },
        createRealtimeChannel: () => channel,
        subscribeRealtimeChannel: () => {}
    }
})
vi.mock('../../../services/plants/PlantService', () => ({
    PlantService: { getAllowedPlantCodes: async () => null }
}))

it('keeps the AUJS tickets when an update leaves them out', async () => {
    const { result } = renderHook(() => useDispatchYard(''))
    await waitFor(() => expect(result.current.feed).toEqual(FEED))
    act(() => handlers.dispatch_feed({ new: { id: 1, last_push_at: '2026-01-05T18:00:20Z' } }))
    expect(result.current.feed).toEqual({ ...FEED, last_push_at: '2026-01-05T18:00:20Z' })
})
