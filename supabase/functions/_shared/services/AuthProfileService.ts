// @ts-ignore
import { PROFILE_SELECT_FIELDS, PROFILES_TABLE, USERS_TABLE } from '../constants/AuthConstants.ts'
// @ts-ignore
import { isValidEmail, normalizeName, nowISO, sanitizeEmail, sanitizeString } from '../utils/AuthUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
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
    const { userId, firstName, lastName, plantCode } = body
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
            plant_code: sanitizeString(plantCode) || '',
            updated_at: nowISO()
        })
        .eq('id', userId)
    if (error) return errorResponse('Failed to update profile', headers, 500)
    return jsonResponse(
        {
            success: true,
            profile: { first_name: normFirst, last_name: normLast, plant_code: plantCode || '' }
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
    const { data: existingUser } = await supabase
        .from(USERS_TABLE)
        .select('id')
        .eq('email', trimmedEmail)
        .neq('id', userId)
        .single()
    if (existingUser) return errorResponse('Email already registered', headers, 409)
    const { error } = await supabase
        .from(USERS_TABLE)
        .update({ email: trimmedEmail, updated_at: nowISO() })
        .eq('id', userId)
    if (error) return errorResponse('Failed to update email', headers, 500)
    return jsonResponse({ success: true }, headers)
}
