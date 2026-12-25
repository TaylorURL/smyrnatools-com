// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { nowIso } from '../utils/AssetFieldUtility.ts'
// @ts-ignore
import { requireAuthenticated } from './SessionAuthService.ts'

interface AssetTables {
    main: string
    history: string
    idKey: string
    /** Explicit FK column name for comment/add-comment queries. Derived from idKey when omitted. */
    fkCol?: string
    comments?: string
    maintenance?: string
}

/** Derives the FK column name from the idKey body field (e.g. "mixerId" → "mixer_id"). */
function deriveFkCol(tables: AssetTables): string {
    if (tables.fkCol) return tables.fkCol
    return tables.idKey
        .replace(/Id$/, '_id')
        .replace(/([A-Z])/g, '_$1')
        .toLowerCase()
        .replace(/^_/, '')
}

export async function handleFetchComments(
    supabase: any,
    body: any,
    tables: AssetTables,
    headers: Record<string, string>
): Promise<Response> {
    const entityId = typeof body?.[tables.idKey] === 'string' ? body[tables.idKey] : null
    if (!entityId) return errorResponse(`${tables.idKey} is required`, headers, 400)
    const fkCol = deriveFkCol(tables)
    const { data, error } = await supabase
        .from(tables.comments!)
        .select('*')
        .eq(fkCol, entityId)
        .order('created_at', { ascending: false })
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function handleAddComment(
    supabase: any,
    body: any,
    req: Request,
    tables: AssetTables,
    headers: Record<string, string>
): Promise<Response> {
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    const entityId = typeof body?.[tables.idKey] === 'string' ? body[tables.idKey] : null
    const text = typeof body?.text === 'string' ? body.text.trim() : ''
    const author = typeof body?.author === 'string' ? body.author.trim() : ''
    if (!entityId) return errorResponse(`${tables.idKey} is required`, headers, 400)
    if (!text) return errorResponse('Comment text is required', headers, 400)
    if (!author) return errorResponse('Author is required', headers, 400)
    const fkCol = deriveFkCol(tables)
    const { data, error } = await supabase
        .from(tables.comments!)
        .insert([{ [fkCol]: entityId, text, author, created_at: nowIso(), permanent: body?.permanent === true }])
        .select()
        .maybeSingle()
    if (error) return errorResponse('Operation failed', headers, 400)

    // Fire-and-forget: notify plant managers and district managers about the comment.
    try {
        const { data: asset } = await supabase
            .from(tables.main)
            .select('assigned_plant, unit_number, number, name')
            .eq('id', entityId)
            .maybeSingle()
        const plantCode = asset?.assigned_plant
        if (plantCode) {
            const assetLabel = asset?.unit_number || asset?.number || asset?.name || entityId
            const assetType = tables.main
                .replace(/_/g, ' ')
                .replace(/\b\w/g, (c: string) => c.toUpperCase())
                .replace(/s$/, '')
            const { data: authorProfile } = await supabase
                .from('users_profiles')
                .select('first_name, last_name')
                .eq('id', author)
                .maybeSingle()
            const commenterName = authorProfile
                ? [authorProfile.first_name, authorProfile.last_name].filter(Boolean).join(' ')
                : 'A team member'
            const baseUrl = Deno.env.get('SUPABASE_URL') ?? ''
            const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
            const internalToken = Deno.env.get('EDGE_INTERNAL_TOKEN') ?? ''
            fetch(`${baseUrl}/functions/v1/email-service/notify-comment-added`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${anonKey}`,
                    'X-Internal-Token': internalToken
                },
                body: JSON.stringify({
                    commenterId: author,
                    commenterName,
                    commentText: text,
                    assetType,
                    assetNumber: assetLabel,
                    plantCode
                })
            }).catch(() => {})
        }
    } catch {
        /* notification failure must never block the comment response */
    }

    return jsonResponse({ data }, headers)
}

export async function handleDeleteComment(
    supabase: any,
    body: any,
    req: Request,
    table: string,
    headers: Record<string, string>
): Promise<Response> {
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    const commentId = typeof body?.commentId === 'string' ? body.commentId : null
    if (!commentId) return errorResponse('Comment ID is required', headers, 400)
    const { error } = await supabase.from(table).delete().eq('id', commentId)
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ success: true }, headers)
}
