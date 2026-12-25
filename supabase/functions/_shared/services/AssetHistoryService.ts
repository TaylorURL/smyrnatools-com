// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { normalize, nowIso } from '../utils/AssetFieldUtility.ts'
// @ts-ignore
import { requireAuthenticated } from './SessionAuthService.ts'

const DEFAULT_HISTORY_LIMIT = 200
const DEFAULT_CLEANLINESS_MONTHS = 6

export async function handleFetchHistory(
    supabase: any,
    body: any,
    table: string,
    idKey: string,
    bodyKey: string,
    headers: Record<string, string>
): Promise<Response> {
    const entityId = typeof body?.[bodyKey] === 'string' ? body[bodyKey] : null
    const limit = Number.isInteger(body?.limit) ? body.limit : null
    if (!entityId) return errorResponse(`${bodyKey} is required`, headers, 400)
    let query = supabase.from(table).select('*').eq(idKey, entityId).order('changed_at', { ascending: false })
    if (limit && limit > 0) query = query.limit(limit)
    const { data, error } = await query
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function handleAddHistory(
    supabase: any,
    body: any,
    req: Request,
    table: string,
    idKey: string,
    bodyKey: string,
    headers: Record<string, string>
): Promise<Response> {
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    const entityId = typeof body?.[bodyKey] === 'string' ? body[bodyKey] : null
    const fieldName = typeof body?.fieldName === 'string' ? body.fieldName : null
    if (!entityId) return errorResponse(`${bodyKey} is required`, headers, 400)
    if (!fieldName) return errorResponse('Field name required', headers, 400)
    const oldValue = body?.oldValue == null ? null : String(body.oldValue)
    const newValue = body?.newValue == null ? null : String(body.newValue)
    const b = normalize(fieldName, oldValue)
    const a = normalize(fieldName, newValue)
    if (b === a) return jsonResponse({ data: null, skipped: true }, headers)
    const userId = auth
    const { data, error } = await supabase
        .from(table)
        .insert({
            [idKey]: entityId,
            field_name: fieldName,
            old_value: b != null ? String(b) : null,
            new_value: a != null ? String(a) : null,
            changed_at: nowIso(),
            changed_by: userId
        })
        .select()
        .maybeSingle()
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ data }, headers)
}

export async function handleFetchCleanlinessHistory(
    supabase: any,
    body: any,
    table: string,
    idKey: string,
    bodyKey: string,
    headers: Record<string, string>
): Promise<Response> {
    const entityId = typeof body?.[bodyKey] === 'string' ? body[bodyKey] : null
    const months = Number.isInteger(body?.months) ? body.months : DEFAULT_CLEANLINESS_MONTHS
    const threshold = new Date()
    threshold.setMonth(threshold.getMonth() - months)
    let query = supabase
        .from(table)
        .select('*')
        .eq('field_name', 'cleanliness_rating')
        .gte('changed_at', threshold.toISOString())
        .order('changed_at', { ascending: true })
        .limit(DEFAULT_HISTORY_LIMIT)
    if (entityId) query = query.eq(idKey, entityId)
    const { data, error } = await query
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ data: data ?? [] }, headers)
}
