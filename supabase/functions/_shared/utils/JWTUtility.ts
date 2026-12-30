// Makes signed HS256 tokens at login (role "authenticated" plus the session ID). The database
// trusts them for row access, so the public anon key alone can't read tables.

const ENCODER = new TextEncoder()

/** RFC 7515 base64url — `+/` → `-_`, padding stripped. */
function base64UrlEncode(bytes: Uint8Array): string {
    let bin = ''
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
    return crypto.subtle.importKey('raw', ENCODER.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
}

/** Signs `payload` with HS256 against the project's JWT secret. */
export async function signJwt(payload: Record<string, unknown>, secret: string): Promise<string> {
    const header = { alg: 'HS256', typ: 'JWT' }
    const encodedHeader = base64UrlEncode(ENCODER.encode(JSON.stringify(header)))
    const encodedPayload = base64UrlEncode(ENCODER.encode(JSON.stringify(payload)))
    const signingInput = `${encodedHeader}.${encodedPayload}`
    const key = await importHmacKey(secret)
    const signature = await crypto.subtle.sign('HMAC', key, ENCODER.encode(signingInput))
    return `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`
}

/** Makes a session token in the shape the database rules expect. It lasts an hour by default; the
 *  app renews it about every 30 minutes. */
export async function mintSessionJwt(
    userId: string,
    sessionId: string,
    secret: string,
    ttlSeconds = 3600
): Promise<string> {
    const now = Math.floor(Date.now() / 1000)
    return signJwt(
        {
            sub: userId,
            role: 'authenticated',
            session_id: sessionId,
            iat: now,
            exp: now + ttlSeconds
        },
        secret
    )
}
