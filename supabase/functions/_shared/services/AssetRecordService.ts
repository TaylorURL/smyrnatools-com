// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { isSameColumnValue, normalizeYear, nowIso } from '../utils/AssetFieldUtility.ts'
// @ts-ignore
import { requireAuthenticated } from './SessionAuthService.ts'

const DEFAULT_SERVICE_THRESHOLD_DAYS = 30

export async function handleFetchByField(
    supabase: any,
    body: any,
    table: string,
    field: string,
    bodyKey: string,
    orderBy: string,
    headers: Record<string, string>
): Promise<Response> {
    const value = typeof body?.[bodyKey] === 'string' ? body[bodyKey] : null
    if (!value) return errorResponse(`${bodyKey} is required`, headers, 400)
    const { data, error } = await supabase.from(table).select('*').eq(field, value).order(orderBy, { ascending: true })
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function handleSearchByField(
    supabase: any,
    body: any,
    table: string,
    field: string,
    orderBy: string,
    headers: Record<string, string>
): Promise<Response> {
    const query = typeof body?.query === 'string' ? body.query.trim() : ''
    if (!query) return errorResponse('Search query is required', headers, 400)
    const { data, error } = await supabase
        .from(table)
        .select('*')
        .ilike(field, `%${query}%`)
        .order(orderBy, { ascending: true })
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function handleFetchNeedingService(
    supabase: any,
    body: any,
    table: string,
    orderBy: string,
    headers: Record<string, string>
): Promise<Response> {
    const dayThreshold = Number.isInteger(body?.dayThreshold) ? body.dayThreshold : DEFAULT_SERVICE_THRESHOLD_DAYS
    const { data, error } = await supabase.from(table).select('*').order(orderBy, { ascending: true })
    if (error) return errorResponse('Operation failed', headers, 400)
    const thresholdDate = new Date()
    thresholdDate.setDate(thresholdDate.getDate() - dayThreshold)
    return jsonResponse(
        {
            data: (data || []).filter((m: any) => !m.last_service_date || new Date(m.last_service_date) < thresholdDate)
        },
        headers
    )
}

const LINKED_COLUMNS = ['assigned_operator', 'assigned_plant', 'assigned_tractor', 'shop_status', 'status']

/** Saves only the columns that differ from `current`, so a save never puts back a value someone else has changed
 *  in another column since `current` was read. An assignment, its plant and its status go together, so two saves at
 *  once never leave an operator on an asset in the shop. */
export async function saveChangedColumns(
    supabase: any,
    table: string,
    id: string,
    current: Record<string, any>,
    next: Record<string, any>
): Promise<{ data: any; error: any }> {
    const isChanged = (column: string) => !isSameColumnValue(next[column], current[column])
    const isAssignable = 'assigned_operator' in next || 'assigned_tractor' in next
    const linked = isAssignable ? LINKED_COLUMNS.filter((column) => column in next) : []
    const saveLinked = linked.some(isChanged)
    const changed = Object.fromEntries(
        Object.entries(next).filter(([column]) => (linked.includes(column) ? saveLinked : isChanged(column)))
    )
    if (!Object.keys(changed).length) return { data: current, error: null }
    return await supabase.from(table).update(changed).eq('id', id).select().maybeSingle()
}

export async function handleVerify(
    supabase: any,
    body: any,
    req: Request,
    table: string,
    idKey: string,
    bodyIdKey: string,
    headers: Record<string, string>
): Promise<Response> {
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    const id = typeof body?.id === 'string' ? body.id : typeof body?.[bodyIdKey] === 'string' ? body[bodyIdKey] : null
    const userId = auth
    if (!id) return errorResponse(`${bodyIdKey} is required`, headers, 400)
    const patch: Record<string, any> = { updated_last: nowIso(), updated_by: userId }
    const y = normalizeYear(body?.year ?? body?.data?.year)
    if (y != null) patch.year = y
    const { data, error } = await supabase.from(table).update(patch).eq('id', id).select().maybeSingle()
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ data }, headers)
}
