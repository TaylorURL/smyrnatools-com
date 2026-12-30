// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

// @ts-ignore
import { isReportSender, nextDay, saveDay } from '../_shared/services/aujs/AujsReportService.ts'
// @ts-ignore
import { requireAuthenticated } from '../_shared/services/SessionAuthService.ts'
// @ts-ignore
import { errorResponse, getCorsHeaders, handleOptions } from '../_shared/utils/CORSUtility.ts'

// Takes each day's AUJS order, ticket and driver reports for the Houston plants from the dispatch desk. The
// extension there reads them and hands them to a signed-in Smyrna Tools tab, which posts them here. The
// reports name customers, so this only takes them in: no answer returns a row, and the tables and the
// storage bucket are closed to every signed-in user.

Deno.serve(async (req) => {
    const origin = req.headers.get('origin')
    if (req.method === 'OPTIONS') return handleOptions(origin)
    const headers = getCorsHeaders(origin)
    if (req.method !== 'POST') return errorResponse('Method not allowed', headers, 405)

    // @ts-ignore Deno env
    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', {
        auth: { autoRefreshToken: false, persistSession: false }
    })
    let body: any = {}
    try {
        body = await req.json()
    } catch {
        return errorResponse('Body must be JSON', headers, 400)
    }
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    // Only the desk's account sends reports.
    if (!(await isReportSender(supabase, auth))) return errorResponse('Forbidden', headers, 403)

    const now = new Date()
    if (body.action === 'next') return await nextDay(supabase, headers, now)
    if (body.action === 'save') return await saveDay(supabase, body, headers, now)
    return errorResponse('Unknown action', headers, 400)
})
