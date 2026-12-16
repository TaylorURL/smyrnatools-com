// Checks that a slow connection doesn't pile up heartbeat pings for one user.

import {
    HEARTBEAT_INTERVAL_MS,
    HEARTBEAT_MAX_RETRIES,
    HEARTBEAT_TIMEOUT_MS
} from '../../../utils/presence/UserPresenceUtility'

const posts = []

vi.mock('../../database/DatabaseService', () => ({
    Database: {
        channel: () => ({ on: () => ({ subscribe: () => ({}) }) }),
        from: () => ({ limit: () => Promise.resolve({ data: [], error: null }), select: () => ({}) }),
        removeChannel: () => {}
    }
}))

vi.mock('../../users/UserService', () => ({
    UserService: { getAllRoles: async () => [], getCurrentUser: async () => null }
}))

vi.mock('../../plants/PlantService', () => ({ PlantService: {} }))

vi.mock('../../../utils/network/APIUtility', () => ({
    SESSION_INVALID_EVENT: 'auth:session-invalid',
    default: {
        post: async (path, body, options) => {
            posts.push({ body, options, path })
            return { json: {}, res: { ok: true, status: 200 } }
        }
    }
}))

let UserPresenceService

beforeAll(async () => {
    UserPresenceService = (await import('../UserPresenceService')).UserPresenceService
})

beforeEach(() => {
    posts.length = 0
    UserPresenceService.currentUserId = 'user-1'
})

describe('heartbeat request policy', () => {
    it('abandons a stalled ping inside its own interval', async () => {
        await UserPresenceService.updateHeartbeat()
        expect(posts).toHaveLength(1)
        expect(posts[0].options.timeout).toBeLessThan(HEARTBEAT_INTERVAL_MS)
    })

    it('retries a dropped ping without letting two pings overlap', async () => {
        await UserPresenceService.updateHeartbeat()
        expect(posts[0].options.maxRetries).toBe(HEARTBEAT_MAX_RETRIES)
        const retryDelayMs = 1000
        const worstCaseMs = HEARTBEAT_TIMEOUT_MS * (HEARTBEAT_MAX_RETRIES + 1) + retryDelayMs * HEARTBEAT_MAX_RETRIES
        expect(worstCaseMs).toBeLessThan(HEARTBEAT_INTERVAL_MS)
    })

    it('sends the ping with keepalive so an unload cannot cut it short', async () => {
        await UserPresenceService.updateHeartbeat()
        expect(posts[0].options.keepalive).toBe(true)
    })
})
