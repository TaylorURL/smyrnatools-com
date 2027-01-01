// @ts-ignore
import { JWT_TTL_SECONDS, PROFILES_TABLE, SESSIONS_TABLE, USERS_TABLE } from '../constants/AuthConstants.ts'
// @ts-ignore
import { isValidEmail, normalizeName, nowISO, sanitizeEmail, validatePasswordStrength } from '../utils/AuthUtility.ts'
// @ts-ignore
import { errorResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { generateSalt, hashPassword } from '../utils/CryptoUtility.ts'
// @ts-ignore
import { mintSessionJwt } from '../utils/JWTUtility.ts'
// @ts-ignore
import { buildSessionCookieHeaders, respondWithCookies } from '../utils/SessionCookieUtility.ts'
// @ts-ignore
import { isEmailTakenEarlier } from './AuthEmailService.ts'
// @ts-ignore
import { assignGuestRole } from './AuthGuestRoleService.ts'
// @ts-ignore
import { getRateLimitKey, isRateLimited } from './AuthRateLimitService.ts'

const PREFERENCES_TABLE = 'users_preferences'
const DEFAULT_BASE_FILTERS = { searchText: '', selectedPlant: '', statusFilter: '', viewMode: 'grid' }
const DEFAULT_ROLE_FILTERS = { roleFilter: '', searchText: '', selectedPlant: '', viewMode: 'grid' }

export async function handleSignUp(supabase: any, req: Request, headers: Record<string, string>): Promise<Response> {
    const { email, password, firstName, lastName, browser, os, device, userAgent } = await req.json()
    if (!email || !password || !firstName || !lastName) return errorResponse('All fields are required', headers, 400)
    const trimmedEmail = sanitizeEmail(email)
    if (!isValidEmail(trimmedEmail)) return errorResponse('Invalid email format', headers, 400)
    if (await isRateLimited(getRateLimitKey(req, `sign-up:${trimmedEmail}`), supabase))
        return errorResponse('Too many sign-up attempts. Please try again later.', headers, 429)
    if (validatePasswordStrength(password).value === 'weak') return errorResponse('Password is too weak', headers, 400)

    const normFirst = normalizeName(firstName)
    const normLast = normalizeName(lastName)
    if (!normFirst || !normLast) return errorResponse('Invalid name format', headers, 400)

    const { data: existingUsers } = await supabase.from(USERS_TABLE).select('id').eq('email', trimmedEmail)
    if (existingUsers?.length) return errorResponse('Email already registered', headers, 409)

    const userId = crypto.randomUUID()
    const now = nowISO()
    const salt = generateSalt()
    const passwordHash = await hashPassword(password, salt)

    const { error: userError } = await supabase.from(USERS_TABLE).insert({
        id: userId,
        email: trimmedEmail,
        password_hash: passwordHash,
        salt,
        created_at: now,
        updated_at: now
    })
    if (userError) return errorResponse('User creation failed', headers, 500)
    // Two sign-ups with one email can both pass the check above, so the later one is taken back here.
    if (await isEmailTakenEarlier(supabase, userId, trimmedEmail, now)) {
        await supabase.from(USERS_TABLE).delete().eq('id', userId)
        return errorResponse('Email already registered', headers, 409)
    }

    const profile = {
        id: userId,
        first_name: normFirst,
        last_name: normLast,
        plant_code: '',
        created_at: now,
        updated_at: now
    }
    const { error: profileError } = await supabase.from(PROFILES_TABLE).insert(profile)
    if (profileError) {
        await supabase.from(USERS_TABLE).delete().eq('id', userId)
        return errorResponse('Profile creation failed', headers, 500)
    }

    /* The account already exists, so these extra steps can't fail sign-up. Failures
     * are logged and returned as `warnings`. */
    const sideEffectResults = await Promise.allSettled([
        supabase
            .from(PREFERENCES_TABLE)
            .upsert(
                {
                    user_id: userId,
                    default_view_mode: null,
                    equipment_filters: DEFAULT_BASE_FILTERS,
                    mixer_filters: DEFAULT_BASE_FILTERS,
                    operator_filters: DEFAULT_BASE_FILTERS,
                    tractor_filters: DEFAULT_BASE_FILTERS,
                    trailer_filters: DEFAULT_BASE_FILTERS,
                    manager_filters: DEFAULT_ROLE_FILTERS,
                    last_viewed_filters: null,
                    selected_region: null,
                    region_overlay_minimized: true,
                    created_at: now,
                    updated_at: now
                },
                { onConflict: 'user_id' }
            )
            .then(({ error: prefError }) => {
                if (prefError) throw prefError
            }),
        assignGuestRole(supabase, userId, now)
    ])
    const warnings: string[] = []
    if (sideEffectResults[0].status === 'rejected') {
        const r = sideEffectResults[0].reason
        console.error('[sign-up] preferences upsert failed:', r?.message || r)
        warnings.push(`preferences:${r?.code || r?.message || 'unknown'}`)
    }
    if (sideEffectResults[1].status === 'rejected') {
        const r = sideEffectResults[1].reason
        console.error('[sign-up] guest role assign failed:', r?.message || r)
        warnings.push(`role:${r?.code || r?.message || 'unknown'}`)
    }

    const signUpSessionId = crypto.randomUUID()
    await supabase.from(SESSIONS_TABLE).insert({
        id: signUpSessionId,
        user_id: userId,
        browser: browser || null,
        os: os || null,
        device: device || null,
        user_agent: userAgent || null,
        created_at: now,
        last_active: now
    })

    let signUpJwt: string | null = null
    let signUpExpiresIn: number | null = null
    const signUpJwtSecret = Deno.env.get('SUPABASE_JWT_SECRET') ?? Deno.env.get('JWT_SECRET')
    if (signUpJwtSecret) {
        signUpJwt = await mintSessionJwt(userId, signUpSessionId, signUpJwtSecret, JWT_TTL_SECONDS)
        signUpExpiresIn = JWT_TTL_SECONDS
    }

    return respondWithCookies(
        {
            id: userId,
            email: trimmedEmail,
            profile,
            sessionId: signUpSessionId,
            jwt: signUpJwt,
            expiresIn: signUpExpiresIn,
            ...(warnings.length > 0 ? { warnings } : {})
        },
        headers,
        buildSessionCookieHeaders(userId, signUpSessionId)
    )
}
