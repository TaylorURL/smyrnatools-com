// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.55.0'
// @ts-ignore
import { errorResponse, getCorsHeaders, handleOptions, jsonResponse } from '../_shared/utils/CORSUtility.ts'
// @ts-ignore
import { isValidEmail, normalizeName, scorePassword, strengthLabel } from '../_shared/utils/AuthUtility.ts'
// @ts-ignore
import {
    handleAdminUpdatePassword,
    handleResetPassword,
    handleUpdatePassword,
    handleVerifyPassword
} from '../_shared/services/AuthPasswordService.ts'
// @ts-ignore
import { handleLoadProfile, handleUpdateEmail, handleUpdateProfile } from '../_shared/services/AuthProfileService.ts'
// @ts-ignore
import {
    handleDeleteSession,
    handleRefreshToken,
    handleRestoreSession,
    handleSignOut,
    handleValidateSession,
    handleWhoami
} from '../_shared/services/AuthSessionLifecycleService.ts'
// @ts-ignore
import { handleSignIn } from '../_shared/services/AuthSignInService.ts'
// @ts-ignore
import { handleSignUp } from '../_shared/services/AuthSignUpService.ts'

function createSupabaseClient(req: Request) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY')
    if (!supabaseUrl || !supabaseKey) throw new Error('Server configuration error')
    return createClient(supabaseUrl, supabaseKey, {
        auth: { autoRefreshToken: false, persistSession: false }
    })
}

Deno.serve(async (req) => {
    const origin = req.headers.get('origin')
    if (req.method === 'OPTIONS') return handleOptions(origin)
    const headers = getCorsHeaders(origin)
    try {
        const url = new URL(req.url)
        const endpoint = url.pathname.split('/').pop()
        const supabase = createSupabaseClient(req)

        // Each handler is awaited here so the catch below answers for its errors.
        switch (endpoint) {
            case 'sign-in':
                return await handleSignIn(supabase, req, headers)

            case 'sign-up':
                return await handleSignUp(supabase, req, headers)

            case 'sign-out':
                return await handleSignOut(supabase, req, headers)

            case 'restore-session':
                return await handleRestoreSession(supabase, req, headers)

            case 'load-profile':
                return await handleLoadProfile(supabase, req, headers)

            case 'update-profile':
                return await handleUpdateProfile(supabase, req, headers)

            case 'update-email':
                return await handleUpdateEmail(supabase, req, headers)

            case 'update-password':
                return await handleUpdatePassword(supabase, req, headers)

            case 'verify-password':
                return await handleVerifyPassword(supabase, req, headers)

            case 'reset-password':
                return await handleResetPassword(supabase, req, headers)

            case 'password-strength': {
                const { password } = await req.json()
                if (!password || password.length < 10) return jsonResponse({ value: 'weak' }, headers)
                return jsonResponse({ value: strengthLabel(scorePassword(password)) }, headers)
            }

            case 'email-is-valid': {
                const { email } = await req.json()
                if (!email) return errorResponse('Email is required', headers, 400)
                return jsonResponse({ isValid: isValidEmail(email) }, headers)
            }

            case 'normalize-name': {
                const { name } = await req.json()
                if (!name) return errorResponse('Name is required', headers, 400)
                return jsonResponse({ normalizedName: normalizeName(name) }, headers)
            }

            case 'admin-update-password':
                return await handleAdminUpdatePassword(supabase, req, headers)

            case 'refresh-token':
                return await handleRefreshToken(supabase, req, headers)

            case 'delete-session':
                return await handleDeleteSession(supabase, req, headers)

            case 'validate-session':
                return await handleValidateSession(supabase, req, headers)

            case 'whoami':
                return await handleWhoami(supabase, req, headers)

            default:
                return errorResponse('Invalid endpoint', headers, 404, { path: url.pathname })
        }
    } catch (error) {
        /* Return the real error message and code so the failing step is visible. These come from
         * this code or the database, never from user input. */
        const err = error as { message?: string; code?: string; details?: string }
        console.error('[auth-service] unhandled error:', err?.message || error, err?.code || '', err?.details || '')
        return errorResponse(err?.message || 'Internal server error', headers, 500, {
            code: err?.code || 'UNKNOWN',
            details: err?.details || null
        })
    }
})
