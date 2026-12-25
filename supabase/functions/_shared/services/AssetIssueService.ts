// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { nowIso } from '../utils/AssetFieldUtility.ts'
// @ts-ignore
import { requireAuthenticated } from './SessionAuthService.ts'

const ALLOWED_SEVERITIES = ['Low', 'Medium', 'High']

export async function handleFetchIssues(
    supabase: any,
    body: any,
    table: string,
    idKey: string,
    bodyKey: string,
    headers: Record<string, string>
): Promise<Response> {
    const entityId = typeof body?.[bodyKey] === 'string' ? body[bodyKey] : null
    if (!entityId) return errorResponse(`${bodyKey} is required`, headers, 400)
    const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq(idKey, entityId)
        .order('time_created', { ascending: false })
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function handleAddIssue(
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
    const issue = typeof body?.issue === 'string' ? body.issue.trim() : ''
    const severityIn = typeof body?.severity === 'string' ? body.severity : ''
    if (!entityId) return errorResponse(`${bodyKey} is required`, headers, 400)
    if (!issue) return errorResponse('Issue description is required', headers, 400)
    const severity = ALLOWED_SEVERITIES.includes(severityIn) ? severityIn : 'Medium'
    const { data, error } = await supabase
        .from(table)
        .insert({
            id: crypto.randomUUID(),
            [idKey]: entityId,
            issue,
            severity,
            time_created: nowIso(),
            created_by: auth,
            permanent: body?.permanent === true
        })
        .select()
        .maybeSingle()
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ data }, headers)
}

export async function handleCompleteIssue(
    supabase: any,
    body: any,
    req: Request,
    table: string,
    headers: Record<string, string>
): Promise<Response> {
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    const issueId = typeof body?.issueId === 'string' ? body.issueId : null
    if (!issueId) return errorResponse('Issue ID is required', headers, 400)
    const { error } = await supabase.from(table).update({ time_completed: nowIso() }).eq('id', issueId)
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ success: true }, headers)
}

export async function handleDeleteIssue(
    supabase: any,
    body: any,
    req: Request,
    table: string,
    headers: Record<string, string>
): Promise<Response> {
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    const issueId = typeof body?.issueId === 'string' ? body.issueId : null
    if (!issueId) return errorResponse('Issue ID is required', headers, 400)
    const { data: issue } = await supabase.from(table).select('id').eq('id', issueId).maybeSingle()
    if (!issue) return errorResponse('Issue not found or already deleted', headers, 404)
    const { error } = await supabase.from(table).delete().eq('id', issueId)
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ success: true }, headers)
}
