// @ts-ignore
import { PROFILE_SELECT_FIELDS, PROFILES_TABLE } from '../constants/AuthConstants.ts'
// @ts-ignore
import { isValidEmail, normalizeName, nowISO, sanitizeEmail, sanitizeString } from '../utils/AuthUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { changeEmail } from './AuthEmailService.ts'
// @ts-ignore
import { requireAuthenticated } from './SessionAuthService.ts'

export async function handleLoadProfile(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const body = await req.json()
    const { userId } = body
    if (!userId) return errorResponse('User ID required', headers, 400)
    const callerUserId = await requireAuthenticated(supabase, req, headers, body)
    if (callerUserId instanceof Response) return callerUserId
    if (callerUserId !== userId) return errorResponse('Forbidden', headers, 403)

    const { data: profileData, error } = await supabase
        .from(PROFILES_TABLE)
        .select(PROFILE_SELECT_FIELDS)
        .eq('id', userId)
        .single()
    if (error) return errorResponse('Failed to load profile', headers, 500)
    return jsonResponse({ profile: profileData ?? {} }, headers)
}

export async function handleUpdateProfile(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const body = await req.json()
    const { userId, firstName, lastName, plantCode, plantUnchanged } = body
    if (!userId || !firstName || !lastName)
        return errorResponse('User ID, first name, and last name required', headers, 400)
    const authProfile = await requireAuthenticated(supabase, req, headers, body)
    if (authProfile instanceof Response) return authProfile
    if (authProfile !== userId) return errorResponse('Forbidden', headers, 403)
    const normFirst = normalizeName(firstName)
    const normLast = normalizeName(lastName)
    if (!normFirst || !normLast) return errorResponse('Invalid name format', headers, 400)
    const { error } = await supabase
        .from(PROFILES_TABLE)
        .update({
            first_name: normFirst,
            last_name: normLast,
            // A page that only shows the plant may hold one an admin has since changed.
            ...(plantUnchanged === true ? {} : { plant_code: sanitizeString(plantCode) || '' }),
            updated_at: nowISO()
        })
        .eq('id', userId)
    if (error) return errorResponse('Failed to update profile', headers, 500)
    return jsonResponse(
        {
            success: true,
            profile: {
                first_name: normFirst,
                last_name: normLast,
                ...(plantUnchanged === true ? {} : { plant_code: plantCode || '' })
            }
        },
        headers
    )
}

export async function handleUpdateEmail(
    supabase: any,
    req: Request,
    headers: Record<string, string>
): Promise<Response> {
    const body = await req.json()
    const { email, userId } = body
    if (!userId) return errorResponse('No authenticated user', headers, 401)
    const authEmail = await requireAuthenticated(supabase, req, headers, body)
    if (authEmail instanceof Response) return authEmail
    if (authEmail !== userId) return errorResponse('Forbidden', headers, 403)
    if (!isValidEmail(email)) return errorResponse('Invalid email', headers, 400)
    const trimmedEmail = sanitizeEmail(email)
    const outcome = await changeEmail(supabase, userId, trimmedEmail)
    if (outcome === 'taken') return errorResponse('Email already registered', headers, 409)
    if (outcome === 'failed') return errorResponse('Failed to update email', headers, 500)
    return jsonResponse({ success: true }, headers)
}
