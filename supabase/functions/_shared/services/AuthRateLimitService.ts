// Rate-limit state lives in the database because edge invocations share no
// memory — an in-process counter would reset on every cold start.
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_ATTEMPTS = 5
const RATE_LIMIT_TABLE = 'rate_limits'

export async function isRateLimited(key: string, supabase: any): Promise<boolean> {
    const now = new Date()
    const windowStart = new Date(now.getTime() - RATE_LIMIT_WINDOW_MS).toISOString()
    try {
        // No scheduled job prunes this table, so each check clears what it can.
        await supabase.from(RATE_LIMIT_TABLE).delete().lt('expires_at', now.toISOString())
        // The attempt goes in before the count, so attempts sent at the same moment all see each other.
        // Random microseconds tell apart two attempts in one millisecond.
        const micros = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
        const attempt = {
            key,
            created_at: now.toISOString().replace('Z', `${micros}Z`),
            expires_at: new Date(now.getTime() + RATE_LIMIT_WINDOW_MS).toISOString()
        }
        const { error: insertError } = await supabase.from(RATE_LIMIT_TABLE).insert(attempt)
        if (insertError) return false // fail open if the database is unavailable
        const { count, error } = await supabase
            .from(RATE_LIMIT_TABLE)
            .select('*', { count: 'exact', head: true })
            .eq('key', key)
            .gte('created_at', windowStart)
        if (error) return false // fail open if the database is unavailable
        if ((count ?? 0) <= RATE_LIMIT_MAX_ATTEMPTS) return false
        // A refused attempt does not count, so waiting out the window is always enough.
        await supabase.from(RATE_LIMIT_TABLE).delete().eq('key', key).eq('created_at', attempt.created_at)
        return true
    } catch {
        return false // fail open on errors
    }
}

export function getRateLimitKey(req: Request, identifier: string): string {
    const forwarded = req.headers.get('x-forwarded-for')
    const ip = forwarded ? forwarded.split(',')[0].trim() : 'unknown'
    return `${ip}:${identifier}`
}
