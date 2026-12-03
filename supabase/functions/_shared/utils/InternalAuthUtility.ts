// Lets other functions and scheduled jobs call session-only endpoints with an `X-Internal-Token`
// header matching the EDGE_INTERNAL_TOKEN secret, kept apart from the service role key.

const HEADER_NAME = 'x-internal-token'

/** Constant-time comparison to avoid timing oracles on the secret. */
function safeEqual(a: string, b: string): boolean {
    if (a.length !== b.length) return false
    let diff = 0
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
    return diff === 0
}

export function isInternalServiceCall(req: Request): boolean {
    // @ts-ignore Deno env
    const expected = Deno.env.get('EDGE_INTERNAL_TOKEN') ?? ''
    if (!expected) return false
    const provided = req.headers.get(HEADER_NAME) ?? ''
    if (!provided) return false
    return safeEqual(provided, expected)
}

export const INTERNAL_TOKEN_HEADER = HEADER_NAME
