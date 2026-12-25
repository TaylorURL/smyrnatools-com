/**
 * Parses comma-separated whitelist from env var into a normalized Set.
 * Returns null when debug mode is off (no filtering needed).
 */
export function getDebugWhitelist(debugMode: boolean): Set<string> | null {
    if (!debugMode) return null
    const raw = Deno.env.get('EMAIL_DEBUG_WHITELIST') || ''
    const entries = raw
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)
    return new Set(entries)
}

/** Filters a recipient array against the whitelist. Returns only whitelisted addresses. */
export function filterRecipients(
    recipients: Array<{ email: string; name?: string }>,
    whitelist: Set<string> | null
): Array<{ email: string; name?: string }> {
    if (!whitelist) return recipients
    return recipients.filter((r) => whitelist.has(r.email.trim().toLowerCase()))
}

/** Validates that a string looks like an email address. */
function isEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

/** Normalizes recipient input — accepts strings or {email, name} objects. */
export function normalizeRecipients(input: unknown): Array<{ email: string; name?: string }> {
    if (!Array.isArray(input)) return []
    return input
        .map((entry) => {
            if (typeof entry === 'string') return { email: entry.trim() }
            if (entry && typeof entry.email === 'string')
                return { email: entry.email.trim(), ...(entry.name ? { name: entry.name } : {}) }
            return null
        })
        .filter((r): r is { email: string; name?: string } => r !== null && isEmail(r.email))
}
