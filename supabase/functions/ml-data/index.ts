// Material Logistics data for scheduled tools, read only: every site, route and setting, in the shapes the app saves.
// The caller signs in like any other (an agent token or a session) and needs the same permission as the app's pages.

// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'
// @ts-ignore
import { requireAuthenticated } from '../_shared/services/SessionAuthService.ts'
// @ts-ignore
import { errorResponse, getCorsHeaders, handleOptions, jsonResponse } from '../_shared/utils/CORSUtility.ts'

const VIEW_PERMISSION = 'material_logistics.view'

Deno.serve(async (req) => {
    const origin = req.headers.get('origin')
    if (req.method === 'OPTIONS') return handleOptions(origin)
    const headers = { ...getCorsHeaders(origin), 'Cache-Control': 'no-store' }
    if (req.method !== 'GET') return errorResponse('GET only', headers, 405)
    try {
        const admin = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
            { auth: { autoRefreshToken: false, persistSession: false } }
        )
        const userId = await requireAuthenticated(admin, req, headers)
        if (userId instanceof Response) return userId
        const roles = await admin.from('users_permissions').select('users_roles(permissions)').eq('user_id', userId)
        if (roles.error) return errorResponse('Operation failed', headers, 502)
        const canView = roles.data?.some((row: any) => row.users_roles?.permissions?.includes(VIEW_PERMISSION))
        if (!canView) return errorResponse('Forbidden: insufficient privileges', headers, 403)

        const items = await admin.from('ml_items').select('doc, id, data')
        if (items.error) return errorResponse('Operation failed', headers, 502)
        const result: Record<string, any> = { links: {}, settings: {}, sites: {} }
        for (const { data, doc, id } of items.data ?? []) {
            if (doc === 'settings') {
                if (id === '_') result.settings = data
            } else if (result[doc] && !data?.deleted) result[doc][id] = data
        }
        return jsonResponse(result, headers)
    } catch {
        return errorResponse('Operation failed', headers, 500)
    }
})
