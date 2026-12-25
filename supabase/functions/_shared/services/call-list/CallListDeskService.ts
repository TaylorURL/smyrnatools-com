// @ts-ignore
import {
    ACCOUNTS_TABLE,
    FOLLOWUPS_TABLE,
    INTERACTIONS_TABLE,
    OPPORTUNITIES_TABLE,
    PROFILES_TABLE
} from '../../constants/call-list/CallListConstants.ts'
// @ts-ignore
import { parseBody } from '../../utils/call-list/CallListRequestUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { requireAuthenticated } from '../SessionAuthService.ts'
// @ts-ignore
import { getAdminClient } from './CallListDatabaseService.ts'

export async function loadRoster(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const admin = getAdminClient()
    const scope = typeof body?.scope === 'string' ? body.scope : 'all'
    let plantCodes: string[] = []
    if (scope === 'my-plants') {
        const { data: prof } = await admin
            .from(PROFILES_TABLE)
            .select('plant_code, additional_assigned_plants')
            .eq('id', auth)
            .maybeSingle()
        const extra = Array.isArray(prof?.additional_assigned_plants) ? prof.additional_assigned_plants : []
        plantCodes = [prof?.plant_code, ...extra].filter((c: unknown): c is string => !!c)
    }
    const { data, error } = await admin.rpc('get_call_list_roster', {
        include_active: body?.includeActive === true,
        scope,
        p_user_id: auth,
        p_plant_codes: plantCodes
    })
    if (error) return errorResponse('Failed to load call list', headers, 400, { detail: error.message })
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function loadMyDesk(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const admin = getAdminClient()
    const [followupsResult, accountsResult, opportunitiesResult, recentActivityResult] = await Promise.all([
        admin
            .from(FOLLOWUPS_TABLE)
            .select('*')
            .eq('assigned_to', auth)
            .eq('status', 'open')
            .order('due_at', { ascending: true, nullsFirst: false })
            .limit(50),
        admin.from(ACCOUNTS_TABLE).select('*').eq('sales_rep_user_id', auth).limit(100),
        admin
            .from(OPPORTUNITIES_TABLE)
            .select('*')
            .eq('owner_user_id', auth)
            .not('stage', 'in', '("won","lost")')
            .order('updated_at', { ascending: false })
            .limit(50),
        admin
            .from(INTERACTIONS_TABLE)
            .select('*')
            .eq('created_by', auth)
            .order('occurred_at', { ascending: false })
            .limit(25)
    ])
    return jsonResponse(
        {
            data: {
                followups: followupsResult.data ?? [],
                accounts: accountsResult.data ?? [],
                opportunities: opportunitiesResult.data ?? [],
                recentActivity: recentActivityResult.data ?? []
            }
        },
        headers
    )
}

export async function loadLeaderboard(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const daysWindow = Number.isInteger(body?.daysWindow) && body.daysWindow > 0 ? Math.min(body.daysWindow, 365) : 30
    const admin = getAdminClient()
    const { data, error } = await admin.rpc('get_call_list_leaderboard', {
        days_window: daysWindow
    })
    if (error) return errorResponse('Failed to load leaderboard', headers, 400, { detail: error.message })
    return jsonResponse({ data: data ?? [], daysWindow }, headers)
}
