// @ts-ignore
import { PINS_TABLE } from '../../constants/call-list/CallListConstants.ts'
// @ts-ignore
import { parseBody } from '../../utils/call-list/CallListRequestUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { requireAuthenticated } from '../SessionAuthService.ts'
// @ts-ignore
import { getAdminClient, lookupUserDisplayName } from './CallListDatabaseService.ts'

export async function savePin(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const lat = Number(body?.lat)
    const lng = Number(body?.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return errorResponse('lat and lng are required', headers, 400)
    const admin = getAdminClient()
    const name = await lookupUserDisplayName(admin, auth)
    const { data: row, error } = await admin
        .from(PINS_TABLE)
        .insert({
            lat,
            lng,
            comment: typeof body?.comment === 'string' ? body.comment : null,
            account_id: typeof body?.accountId === 'string' ? body.accountId : null,
            label: typeof body?.label === 'string' ? body.label : null,
            created_by: auth,
            created_by_name: name
        })
        .select()
        .maybeSingle()
    if (error) return errorResponse('Failed to save pin', headers, 400, { detail: error.message })
    return jsonResponse({ data: row }, headers)
}

export async function listPins(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const admin = getAdminClient()
    const limit = Number.isInteger(body?.limit) ? body.limit : 200
    let q = admin.from(PINS_TABLE).select('*').order('created_at', { ascending: false }).limit(limit)
    if (body?.mineOnly === true) q = q.eq('created_by', auth)
    const { data, error } = await q
    if (error) return errorResponse('Failed to load pins', headers, 400, { detail: error.message })
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function deletePin(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const id = typeof body?.id === 'string' ? body.id : ''
    if (!id) return errorResponse('id is required', headers, 400)
    const admin = getAdminClient()
    const { error } = await admin.from(PINS_TABLE).delete().eq('id', id).eq('created_by', auth)
    if (error) return errorResponse('Failed to delete pin', headers, 400, { detail: error.message })
    return jsonResponse({ success: true }, headers)
}
