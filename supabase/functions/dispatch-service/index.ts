// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

// @ts-ignore
import { saveSchedule } from '../_shared/services/dispatch/DispatchScheduleService.ts'
// @ts-ignore
import { saveYardSnapshot } from '../_shared/services/dispatch/DispatchYardService.ts'
// @ts-ignore
import { requireAuthenticated } from '../_shared/services/SessionAuthService.ts'
// @ts-ignore
import { errorResponse, getCorsHeaders, handleOptions, jsonResponse } from '../_shared/utils/CORSUtility.ts'

// Also takes the day's AUJS load schedule and orders from the same desk. It keeps each order in `dispatch_orders`
// as history, and the day as it stands on `dispatch_feed`, so the
// page can show each plant's yards and mark it behind schedule the moment a load misses its leave time.
// Takes the yard snapshot the Samsara bridge reads on the dispatch desk. The bridge hands it to a
// signed-in Smyrna Tools tab, which posts it here under that user's session. It keeps
// `dispatch_yard_trucks` current for every mixer it has matched, at every hour: in plant hours a
// truck's yard clock starts when it rolls into a plant's yard, or when its engine first turns on
// there in the morning, and clears when it leaves; the moment a running truck shuts off, in a yard
// or anywhere else, is kept until it starts again.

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
    const now = new Date()

    // The yard score's limit is one number for everybody, kept on the feed row every open page follows.
    if (body.source === 'settings') {
        const minutes = body.minutes
        if (!Number.isInteger(minutes) || minutes < 1 || minutes > 120) {
            return errorResponse('minutes must be a whole number from 1 to 120', headers, 400)
        }
        const { error } = await supabase.from('dispatch_feed').update({ score_minutes: minutes }).eq('id', 1)
        if (error) return errorResponse('Could not save the setting', headers, 500)
        return jsonResponse({ ok: true }, headers)
    }

    if (body.source === 'aujs') return await saveSchedule(supabase, body, headers, now)

    if (body.status && body.status !== 'live') {
        await supabase
            .from('dispatch_feed')
            .update({
                detail: String(body.detail || '').slice(0, 300),
                last_push_at: now.toISOString(),
                status: String(body.status).slice(0, 20)
            })
            .eq('id', 1)
        return jsonResponse({ ok: true }, headers)
    }

    return await saveYardSnapshot(supabase, body, headers, now)
})
