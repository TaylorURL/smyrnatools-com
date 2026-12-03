// Checks that the live socket ends up with the session JWT, not the anon key, which would get
// every subscription refused.

const SESSION_JWT = 'session-jwt'
const ANON_KEY = 'test-anon-key'

vi.mock('../../auth/SessionService', () => ({
    ensureFreshJwt: async () => SESSION_JWT,
    getSessionJwt: () => SESSION_JWT,
    refreshRejectedJwt: async () => SESSION_JWT,
    registerRealtimeAuthApplier: () => {}
}))

let Database

beforeAll(async () => {
    vi.stubEnv('REACT_APP_SUPABASE_URL', 'https://test.supabase.co')
    vi.stubEnv('REACT_APP_SUPABASE_ANON_KEY', ANON_KEY)
    Database = (await import('../DatabaseService')).Database
})

afterAll(() => vi.unstubAllEnvs())

describe('realtime authentication', () => {
    it('answers the socket with the session JWT', async () => {
        expect(await Database.realtime.accessToken()).toBe(SESSION_JWT)
    })

    it('keeps the session JWT when the socket re-reads the token on connect', async () => {
        await Database.realtime.setAuth(SESSION_JWT)
        // What RealtimeClient.connect does before it opens the socket.
        await Database.realtime.setAuth()
        expect(Database.realtime.accessTokenValue).toBe(SESSION_JWT)
    })
})
