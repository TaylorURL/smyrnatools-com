/**
 * Shared cryptographic helpers for password hashing with PBKDF2.
 * A stored hash is `pbkdf2:<iterations>:<hex>`. Two older shapes still verify
 * and are re-hashed on the next good login: `pbkdf2:<hex>` (100k iterations)
 * and a bare single-pass SHA-256 hex.
 */

const PBKDF2_ITERATIONS = 600_000
const PBKDF2_UNSTAMPED_ITERATIONS = 100_000
const PBKDF2_HASH_BITS = 256
const PBKDF2_PREFIX = 'pbkdf2:'
const SALT_BYTE_LENGTH = 16

export function bytesToHex(bytes: Uint8Array): string {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function generateSalt(): string {
    const randomBytes = new Uint8Array(SALT_BYTE_LENGTH)
    crypto.getRandomValues(randomBytes)
    return bytesToHex(randomBytes)
}

async function pbkdf2Hex(password: string, salt: string, iterations: number): Promise<string> {
    const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
        'deriveBits'
    ])
    const derived = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations, hash: 'SHA-256' },
        keyMaterial,
        PBKDF2_HASH_BITS
    )
    return bytesToHex(new Uint8Array(derived))
}

/** Hashes a password with PBKDF2-SHA-256 at the current iteration count. Returns `pbkdf2:<iterations>:<hex>`. */
export async function hashPassword(password: string, salt: string): Promise<string> {
    return `${PBKDF2_PREFIX}${PBKDF2_ITERATIONS}:${await pbkdf2Hex(password, salt, PBKDF2_ITERATIONS)}`
}

/** Compares two strings without stopping at the first difference. */
function sameString(a: string, b: string): boolean {
    if (a.length !== b.length) return false
    let diff = 0
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
    return diff === 0
}

/** Legacy single-pass SHA-256 hash for backward-compatible verification. */
export async function legacySha256Hash(password: string, salt: string): Promise<string> {
    const dataBuffer = new TextEncoder().encode(password + salt)
    const hash = await crypto.subtle.digest('SHA-256', dataBuffer)
    return bytesToHex(new Uint8Array(hash))
}

/**
 * Verifies a password against a stored hash in any of the three shapes.
 * Returns `{valid, needsRehash}`; needsRehash is true when the password is
 * right but the stored hash is weaker than the current one.
 */
export async function verifyPassword(
    password: string,
    salt: string,
    storedHash: string
): Promise<{ valid: boolean; needsRehash: boolean }> {
    if (storedHash.startsWith(PBKDF2_PREFIX)) {
        const parts = storedHash.slice(PBKDF2_PREFIX.length).split(':')
        const stamped = parts.length === 2
        const iterations = stamped ? Number(parts[0]) : PBKDF2_UNSTAMPED_ITERATIONS
        if (parts.length > 2 || !Number.isInteger(iterations) || iterations < 1 || iterations > PBKDF2_ITERATIONS) {
            return { valid: false, needsRehash: false }
        }
        const valid = sameString(await pbkdf2Hex(password, salt, iterations), parts[parts.length - 1])
        return { valid, needsRehash: valid && iterations < PBKDF2_ITERATIONS }
    }

    // Legacy SHA-256 path — flag for re-hash if valid
    const valid = sameString(await legacySha256Hash(password, salt), storedHash)
    return { valid, needsRehash: valid }
}

/** Re-hashes a password with PBKDF2 and updates the user's credentials in the database. */
export async function rehashAndUpdate(
    supabase: any,
    userId: string,
    password: string,
    usersTable: string
): Promise<void> {
    const newSalt = generateSalt()
    const newHash = await hashPassword(password, newSalt)
    await supabase
        .from(usersTable)
        .update({
            password_hash: newHash,
            salt: newSalt,
            updated_at: new Date().toISOString()
        })
        .eq('id', userId)
}
