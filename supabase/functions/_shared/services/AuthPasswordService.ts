// @ts-ignore
import { SESSIONS_TABLE, USERS_TABLE } from '../constants/AuthConstants.ts'
// @ts-ignore
import {
    envOrDefault,
    generateRandomPassword,
    isValidEmail,
    nowISO,
    sanitizeEmail,
    validatePasswordStrength
} from '../utils/AuthUtility.ts'
// @ts-ignore
import { buildThemeConfig } from '../utils/EmailThemeUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { generateSalt, hashPassword, verifyPassword } from '../utils/CryptoUtility.ts'
import { buildForgotPasswordEmail } from '../utils/ForgotPasswordEmailUtility.js'
// @ts-ignore
import { getRateLimitKey, isRateLimited } from './AuthRateLimitService.ts'
// @ts-ignore
import { postEmail } from './EmailDeliveryService.ts'
// @ts-ignore
import { requireAuthenticated } from './SessionAuthService.ts'

const ELEVATED_WEIGHT_THRESHOLD = 75
const DEFAULT_FRONTEND_URL = 'https://smyrnatools.com'
const DEFAULT_LOGO_URL = 'https://smyrnatools.com/static/media/SmyrnaLogo.d7f873f3da1747602db3.png'
const RESET_PASSWORD_MESSAGE = 'If an account exists for this email, a new password has been sent.'

async function requireElevatedCaller(supabase: any, req: Request, headers: any, body?: any): Promise<Response | null> {
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    const { data } = await supabase.from('users_permissions').select('role_id, users_roles(weight)').eq('user_id', auth)
    const isElevated = data?.some((p: any) => (p.users_roles?.weight ?? 0) > ELEVATED_WEIGHT_THRESHOLD)
    if (!isElevated) return errorResponse('Forbidden: insufficient privileges', headers, 403)
    return null
}

export async function handleUpdatePassword(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const body = await req.json()
    const { password, currentPassword, userId } = body
    if (!userId) return errorResponse('No authenticated user', headers, 401)
    const authPwd = await requireAuthenticated(supabase, req, headers, body)
    if (authPwd instanceof Response) return authPwd
    if (authPwd !== userId) return errorResponse('Forbidden', headers, 403)
    /* Require the current password too, so a stolen session can't lock out the real
       owner. */
    if (!currentPassword) return errorResponse('Current password is required', headers, 400)
    const { data: current, error: currentErr } = await supabase
        .from(USERS_TABLE)
        .select('password_hash, salt')
        .eq('id', userId)
        .single()
    if (currentErr || !current) return errorResponse('User not found', headers, 404)
    const { valid: currentValid } = await verifyPassword(currentPassword, current.salt, current.password_hash)
    if (!currentValid) return errorResponse('Current password is incorrect', headers, 401)
    if (validatePasswordStrength(password).value === 'weak') return errorResponse('Weak password', headers, 400)
    const salt = generateSalt()
    const passwordHash = await hashPassword(password, salt)
    const { data: saved, error } = await supabase
        .from(USERS_TABLE)
        .update({ password_hash: passwordHash, salt, updated_at: nowISO() })
        .eq('id', userId)
        .eq('password_hash', current.password_hash)
        .select('id')
    if (error) return errorResponse('Failed to update password', headers, 500)
    if (!saved?.length) return errorResponse('Current password is incorrect', headers, 401)
    // Invalidate all other active sessions for this user (keep current session)
    const currentSessionId = body.__sessionId || req.headers.get('x-session-id')
    if (currentSessionId) {
        await supabase
            .from(SESSIONS_TABLE)
            .delete()
            .eq('user_id', userId)
            .neq('id', currentSessionId)
            .then(() => {})
            .catch(() => {})
    }
    return jsonResponse({ success: true }, headers)
}

export async function handleVerifyPassword(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const body = await req.json()
    const { userId, currentPassword } = body
    if (!userId || !currentPassword) return errorResponse('User ID and current password are required', headers, 400)
    const authVerify = await requireAuthenticated(supabase, req, headers, body)
    if (authVerify instanceof Response) return authVerify
    if (authVerify !== userId) return errorResponse('Forbidden', headers, 403)
    const { data, error } = await supabase.from(USERS_TABLE).select('id, password_hash, salt').eq('id', userId).single()
    if (error || !data) return errorResponse('User not found', headers, 404)
    const { valid } = await verifyPassword(currentPassword, data.salt, data.password_hash)
    if (!valid) return errorResponse('Current password is incorrect', headers, 401)
    return jsonResponse({ success: true }, headers)
}

export async function handleResetPassword(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const { email } = await req.json()
    const genericResponse = jsonResponse({ message: RESET_PASSWORD_MESSAGE }, headers)
    if (!isValidEmail(email)) return genericResponse
    const trimmedEmail = sanitizeEmail(email)
    if (await isRateLimited(getRateLimitKey(req, `reset:${trimmedEmail}`), supabase)) return genericResponse
    const { data: user, error: userErr } = await supabase
        .from(USERS_TABLE)
        .select('id, password_hash, salt')
        .eq('email', trimmedEmail)
        .single()
    if (userErr || !user) return genericResponse

    const newPassword = generateRandomPassword()
    if (validatePasswordStrength(newPassword).value === 'weak') return genericResponse
    const salt = generateSalt()
    const passwordHash = await hashPassword(newPassword, salt)
    const { error: updateError } = await supabase
        .from(USERS_TABLE)
        .update({
            password_hash: passwordHash,
            salt,
            updated_at: nowISO()
        })
        .eq('id', user.id)
    if (updateError) return genericResponse
    const loginUrl = `${envOrDefault('FRONTEND_URL', DEFAULT_FRONTEND_URL)}/login`
    const { subject, text, html } = buildForgotPasswordEmail({
        newPassword,
        loginUrl,
        theme: buildThemeConfig(),
        logoUrl: envOrDefault('LOGO_URL', DEFAULT_LOGO_URL)
    })
    const { sent, reason } = await postEmail({ subject, text, html, to: [{ email: trimmedEmail }] })
    if (!sent) {
        // Nobody has the new password, so the old one goes back unless it was changed again meanwhile.
        console.error('Password reset email not sent:', reason)
        const { error: restoreError } = await supabase
            .from(USERS_TABLE)
            .update({ password_hash: user.password_hash, salt: user.salt, updated_at: nowISO() })
            .eq('id', user.id)
            .eq('password_hash', passwordHash)
        if (restoreError) console.error('Old password not restored:', restoreError.message)
        return genericResponse
    }
    // Invalidate all active sessions for this user after password reset
    await supabase
        .from(SESSIONS_TABLE)
        .delete()
        .eq('user_id', user.id)
        .then(() => {})
        .catch(() => {})
    return genericResponse
}

export async function handleAdminUpdatePassword(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const body = await req.json()
    const authErr = await requireElevatedCaller(supabase, req, headers, body)
    if (authErr) return authErr
    const { userId, password } = body
    if (!userId || !password) return errorResponse('User ID and password are required', headers, 400)
    if (validatePasswordStrength(password).value === 'weak') return errorResponse('Password is too weak', headers, 400)
    const salt = generateSalt()
    const passwordHash = await hashPassword(password, salt)
    const { error } = await supabase
        .from(USERS_TABLE)
        .update({ password_hash: passwordHash, salt, updated_at: nowISO() })
        .eq('id', userId)
    if (error) return errorResponse('Failed to update password', headers, 500)
    // Invalidate all active sessions for the target user
    await supabase
        .from(SESSIONS_TABLE)
        .delete()
        .eq('user_id', userId)
        .then(() => {})
        .catch(() => {})
    return jsonResponse({ success: true }, headers)
}
