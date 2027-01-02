// @ts-ignore
import {
    JWT_TTL_SECONDS,
    PROFILE_SELECT_FIELDS,
    PROFILES_TABLE,
    SESSIONS_TABLE,
    USERS_TABLE
} from '../constants/AuthConstants.ts'
// @ts-ignore
import { isValidEmail, nowISO, sanitizeEmail } from '../utils/AuthUtility.ts'
// @ts-ignore
import { errorResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { generateSalt, hashPassword, verifyPassword } from '../utils/CryptoUtility.ts'
// @ts-ignore
import { mintSessionJwt } from '../utils/JWTUtility.ts'
// @ts-ignore
import { buildSessionCookieHeaders, respondWithCookies } from '../utils/SessionCookieUtility.ts'
// @ts-ignore
import { getRateLimitKey, isRateLimited } from './AuthRateLimitService.ts'
// @ts-ignore
import { notifyGuestLoginIfApplicable } from './GuestLoginNotificationService.ts'

// `date` columns hold the Central-time day; in UTC an evening login would land on tomorrow.
// Deno can't import the app's helper, so the zone is repeated here.
const CENTRAL = 'America/Chicago'
const centralDay = (at = new Date()) =>
    new Intl.DateTimeFormat('en-CA', {
        day: '2-digit',
        month: '2-digit',
        timeZone: CENTRAL,
        year: 'numeric'
    }).format(at)

/** Saves the password again with PBKDF2, unless it was changed since `storedHash` was read. */
async function rehashAndUpdate(
    supabase: any,
    userId: string,
    password: string,
    storedHash: string,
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
        .eq('password_hash', storedHash)
}

export async function handleSignIn(supabase: any, req: Request, headers: Record<string, string>): Promise<Response> {
    const { email, password, browser, os, device, userAgent } = await req.json()
    if (!email?.trim() || !password) return errorResponse('Email and password are required', headers, 400)
    const trimmedEmail = sanitizeEmail(email)
    if (!isValidEmail(trimmedEmail)) return errorResponse('Invalid email format', headers, 400)
    if (await isRateLimited(getRateLimitKey(req, `sign-in:${trimmedEmail}`), supabase))
        return errorResponse('Too many login attempts. Please try again later.', headers, 429)

    const { data, error } = await supabase
        .from(USERS_TABLE)
        .select('id, email, password_hash, salt')
        .eq('email', trimmedEmail)
        .single()
    if (error || !data) return errorResponse('Invalid credentials', headers, 401)

    const { valid, needsRehash } = await verifyPassword(password, data.salt, data.password_hash)
    if (!valid) return errorResponse('Invalid credentials', headers, 401)

    if (needsRehash) {
        await rehashAndUpdate(supabase, data.id, password, data.password_hash, USERS_TABLE).catch(() => {})
    }

    supabase
        .from(USERS_TABLE)
        .update({ last_login_at: centralDay() })
        .eq('id', data.id)
        .then(() => {})
        .catch(() => {})

    const now = nowISO()
    const sessionId = crypto.randomUUID()
    await supabase.from(SESSIONS_TABLE).insert({
        id: sessionId,
        user_id: data.id,
        browser: browser || null,
        os: os || null,
        device: device || null,
        user_agent: userAgent || null,
        created_at: now,
        last_active: now
    })

    const { data: profile } = await supabase
        .from(PROFILES_TABLE)
        .select(PROFILE_SELECT_FIELDS)
        .eq('id', data.id)
        .single()

    /* Emails the admin in the background if this user is Guest-only. */
    notifyGuestLoginIfApplicable(supabase, {
        browser: browser || null,
        device: device || null,
        email: data.email,
        os: os || null,
        profile: profile ?? null,
        sessionId,
        userId: data.id
    }).catch(() => {})

    let jwt: string | null = null
    let expiresIn: number | null = null
    const jwtSecret = Deno.env.get('SUPABASE_JWT_SECRET') ?? Deno.env.get('JWT_SECRET')
    if (jwtSecret) {
        jwt = await mintSessionJwt(data.id, sessionId, jwtSecret, JWT_TTL_SECONDS)
        expiresIn = JWT_TTL_SECONDS
    }

    const responseBody = {
        id: data.id,
        email: data.email,
        profile: profile ?? {},
        sessionId,
        jwt,
        expiresIn
    }
    return respondWithCookies(responseBody, headers, buildSessionCookieHeaders(data.id, sessionId))
}
