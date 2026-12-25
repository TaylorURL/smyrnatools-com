// @ts-ignore
import {
    FOLLOWUPS_TABLE,
    NOTIFICATIONS_TABLE,
    VALID_FOLLOWUP_STATUS
} from '../../constants/call-list/CallListConstants.ts'
// @ts-ignore
import { parseBody } from '../../utils/call-list/CallListRequestUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { requireAuthenticated } from '../SessionAuthService.ts'
// @ts-ignore
import { getAdminClient, lookupUserDisplayName } from './CallListDatabaseService.ts'

export async function listFollowups(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const admin = getAdminClient()
    let q = admin.from(FOLLOWUPS_TABLE).select('*').order('due_at', { ascending: true, nullsFirst: false })
    if (body?.mineOnly === true) {
        q = q.eq('assigned_to', auth)
        // Default to open status when mineOnly is set and no explicit status given.
        if (!body?.status) q = q.eq('status', 'open')
    } else if (typeof body?.assignedTo === 'string' && body.assignedTo) {
        q = q.eq('assigned_to', body.assignedTo)
    }
    if (typeof body?.accountId === 'string' && body.accountId) q = q.eq('account_id', body.accountId)
    if (typeof body?.status === 'string' && body.status) q = q.eq('status', body.status)
    const { data, error } = await q
    if (error) return errorResponse('Failed to load followups', headers, 400, { detail: error.message })
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function saveFollowup(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    if (!title) return errorResponse('title is required', headers, 400)
    const status = VALID_FOLLOWUP_STATUS.has(body?.status) ? body.status : 'open'
    const admin = getAdminClient()
    const followupRow: Record<string, unknown> = {
        title,
        status,
        details: typeof body?.details === 'string' ? body.details : undefined,
        due_at: typeof body?.dueAt === 'string' ? body.dueAt : undefined,
        assigned_to: typeof body?.assignedTo === 'string' ? body.assignedTo : undefined,
        snooze_until: typeof body?.snoozeUntil === 'string' ? body.snoozeUntil : undefined,
        source_interaction_id: typeof body?.sourceInteractionId === 'string' ? body.sourceInteractionId : undefined
    }
    Object.keys(followupRow).forEach((k) => followupRow[k] === undefined && delete followupRow[k])
    let result
    if (typeof body?.id === 'string' && body.id) {
        result = await admin
            .from(FOLLOWUPS_TABLE)
            .update({ ...followupRow, updated_at: new Date().toISOString() })
            .eq('id', body.id)
            .select()
            .maybeSingle()
    } else {
        const accountId = typeof body?.accountId === 'string' ? body.accountId : ''
        if (!accountId) return errorResponse('accountId is required when creating a followup', headers, 400)
        result = await admin
            .from(FOLLOWUPS_TABLE)
            .insert({ ...followupRow, account_id: accountId, created_by: auth })
            .select()
            .maybeSingle()
    }
    if (result.error) return errorResponse('Failed to save followup', headers, 400, { detail: result.error.message })
    // Notify the assignee when it's someone other than the creator.
    const assignedTo = typeof body?.assignedTo === 'string' ? body.assignedTo : null
    if (assignedTo && assignedTo !== auth) {
        const assignerName = await lookupUserDisplayName(admin, auth)
        admin
            .from(NOTIFICATIONS_TABLE)
            .insert({
                user_id: assignedTo,
                type: 'followup_assigned',
                title: `Follow-up assigned to you`,
                message: `${assignerName ?? 'Someone'} assigned you: ${title}`,
                read: false,
                created_at: new Date().toISOString()
            })
            .then(({ error: notifError }) => {
                if (notifError)
                    console.error('[call-list-service] followup notification insert failed', notifError.message)
            })
    }
    return jsonResponse({ data: result.data }, headers)
}

export async function completeFollowup(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const id = typeof body?.id === 'string' ? body.id.trim() : ''
    if (!id) return errorResponse('id is required', headers, 400)
    const admin = getAdminClient()
    const { data, error } = await admin
        .from(FOLLOWUPS_TABLE)
        .update({
            status: 'done',
            completed_at: new Date().toISOString(),
            completed_by: auth,
            updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .maybeSingle()
    if (error) return errorResponse('Failed to complete followup', headers, 400, { detail: error.message })
    return jsonResponse({ data }, headers)
}

export async function deleteFollowup(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const id = typeof body?.id === 'string' ? body.id.trim() : ''
    if (!id) return errorResponse('id is required', headers, 400)
    const admin = getAdminClient()
    const { error } = await admin.from(FOLLOWUPS_TABLE).delete().eq('id', id)
    if (error) return errorResponse('Failed to delete followup', headers, 400, { detail: error.message })
    return jsonResponse({ success: true }, headers)
}
