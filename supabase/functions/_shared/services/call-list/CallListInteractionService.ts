// @ts-ignore
import {
    ACCOUNTS_TABLE,
    INTERACTIONS_TABLE,
    NOTIFICATIONS_TABLE,
    OPPORTUNITIES_TABLE,
    VALID_LENSES,
    VALID_OUTCOMES,
    VALID_TYPES
} from '../../constants/call-list/CallListConstants.ts'
// @ts-ignore
import { parseBody } from '../../utils/call-list/CallListRequestUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { requireAuthenticated } from '../SessionAuthService.ts'
// @ts-ignore
import { getAdminClient, lookupUserDisplayName } from './CallListDatabaseService.ts'

export async function logInteraction(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const accountId = typeof body?.accountId === 'string' ? body.accountId : ''
    if (!accountId) return errorResponse('accountId is required', headers, 400)
    const type = VALID_TYPES.has(body?.interactionType) ? body.interactionType : 'note'
    const lens = VALID_LENSES.has(body?.roleLens) ? body.roleLens : 'general'
    const outcome = type === 'call' && VALID_OUTCOMES.has(body?.outcome) ? body.outcome : null
    const mentionUserIds = Array.isArray(body?.mentionUserIds) ? body.mentionUserIds : []
    const admin = getAdminClient()
    const interactionName = await lookupUserDisplayName(admin, auth)
    const { data: acct } = await admin
        .from(ACCOUNTS_TABLE)
        .select('customer_num, name')
        .eq('id', accountId)
        .maybeSingle()
    const { data, error } = await admin
        .from(INTERACTIONS_TABLE)
        .insert({
            account_id: accountId,
            customer_num: acct?.customer_num ?? null,
            interaction_type: type,
            role_lens: lens,
            outcome,
            comment: typeof body?.comment === 'string' ? body.comment : null,
            occurred_at: typeof body?.occurredAt === 'string' ? body.occurredAt : new Date().toISOString(),
            created_by: auth,
            created_by_name: interactionName,
            participant_user_ids: mentionUserIds
        })
        .select()
        .maybeSingle()
    if (error) return errorResponse('Failed to log interaction', headers, 400, { detail: error.message })
    // Best-effort mention notifications — failure does not abort the response.
    const mentionTargets = mentionUserIds.filter((uid: string) => uid !== auth)
    if (mentionTargets.length > 0) {
        const notificationRows = mentionTargets.map((uid: string) => ({
            user_id: uid,
            type: 'mention',
            title: `${interactionName ?? 'Someone'} mentioned you`,
            message: acct?.name ? `In a note on ${acct.name}` : 'In a CRM interaction note',
            read: false,
            created_at: new Date().toISOString()
        }))
        admin
            .from(NOTIFICATIONS_TABLE)
            .insert(notificationRows)
            .then(({ error: notifError }) => {
                if (notifError)
                    console.error('[call-list-service] mention notification insert failed', notifError.message)
            })
    }
    // A meeting, site visit or booked call creates a deal if the account has no open one.
    const isPositiveSignal =
        type === 'meeting' ||
        type === 'site_visit' ||
        (type === 'call' && (outcome === 'booked' || outcome === 'will_book_again'))
    // Awaited, since Deno can stop right after the response and drop unawaited work.
    if (isPositiveSignal) {
        try {
            const { data: existingOpp } = await admin
                .from(OPPORTUNITIES_TABLE)
                .select('id')
                .eq('account_id', accountId)
                .not('stage', 'in', '("won","lost")')
                .limit(1)
            if (!existingOpp?.length) {
                const { data: acctDetail } = await admin
                    .from(ACCOUNTS_TABLE)
                    .select('name, sales_rep_user_id')
                    .eq('id', accountId)
                    .maybeSingle()
                const acctName = acctDetail?.name ?? 'Unknown'
                const dealStage = outcome === 'booked' ? 'quoted' : 'contacted'
                await admin.from(OPPORTUNITIES_TABLE).insert({
                    account_id: accountId,
                    title: `Active deal — ${acctName}`,
                    stage: dealStage,
                    owner_user_id: acctDetail?.sales_rep_user_id ?? null,
                    source: 'activity',
                    created_by: auth
                })
                await keepOneActivityDeal(admin, accountId)
            }
        } catch (autoCreateError: unknown) {
            const msg = autoCreateError instanceof Error ? autoCreateError.message : String(autoCreateError)
            console.error('[call-list-service] auto-deal creation failed', msg)
        }
    }
    return jsonResponse({ data }, headers)
}

/** Two activities logged at the same moment each open a deal. Every run that finds more than one open deal keeps the
 *  same one, a deal someone made by hand first, then the lowest ID. */
async function keepOneActivityDeal(admin: any, accountId: string): Promise<void> {
    const { data: open } = await admin
        .from(OPPORTUNITIES_TABLE)
        .select('id, source')
        .eq('account_id', accountId)
        .not('stage', 'in', '("won","lost")')
        .order('id')
    if (!open || open.length < 2) return
    const kept = open.find((deal: any) => deal.source !== 'activity') ?? open[0]
    const extra = open.filter((deal: any) => deal.source === 'activity' && deal.id !== kept.id)
    if (!extra.length) return
    await admin
        .from(OPPORTUNITIES_TABLE)
        .delete()
        .in(
            'id',
            extra.map((deal: any) => deal.id)
        )
}

export async function listInteractions(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const admin = getAdminClient()
    const limit = Number.isInteger(body?.limit) ? body.limit : 100
    let q = admin.from(INTERACTIONS_TABLE).select('*').order('occurred_at', { ascending: false }).limit(limit)
    if (typeof body?.accountId === 'string' && body.accountId) q = q.eq('account_id', body.accountId)
    else if (typeof body?.customerNum === 'string' && body.customerNum) q = q.eq('customer_num', body.customerNum)
    else return errorResponse('accountId or customerNum is required', headers, 400)
    const { data, error } = await q
    if (error) return errorResponse('Failed to load interactions', headers, 400, { detail: error.message })
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function listRecentActivity(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const limit = Number.isInteger(body?.limit) && body.limit > 0 ? Math.min(body.limit, 500) : 200
    const admin = getAdminClient()
    const { data, error } = await admin
        .from(INTERACTIONS_TABLE)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit)
    if (error) return errorResponse('Failed to load activity', headers, 400)
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function logCall(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    if (!VALID_OUTCOMES.has(body?.outcome)) return errorResponse('valid outcome is required', headers, 400)
    const admin = getAdminClient()
    const customerNum = typeof body?.customerNum === 'string' ? body.customerNum : ''
    const { data: acct } = await admin.from(ACCOUNTS_TABLE).select('id').eq('customer_num', customerNum).maybeSingle()
    if (!acct) return errorResponse('Unknown customer', headers, 404)
    const name = await lookupUserDisplayName(admin, auth)
    const { data, error } = await admin
        .from(INTERACTIONS_TABLE)
        .insert({
            account_id: acct.id,
            customer_num: customerNum,
            interaction_type: 'call',
            role_lens: 'general',
            outcome: body.outcome,
            comment: typeof body?.comment === 'string' ? body.comment : null,
            occurred_at: new Date().toISOString(),
            created_by: auth,
            created_by_name: name
        })
        .select()
        .maybeSingle()
    if (error) return errorResponse('Failed to save call', headers, 400, { detail: error.message })
    return jsonResponse({ data }, headers)
}

export async function deleteLog(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const logId = typeof body?.logId === 'string' ? body.logId.trim() : ''
    if (!logId) return errorResponse('logId is required', headers, 400)
    const admin = getAdminClient()
    const { data, error } = await admin
        .from(INTERACTIONS_TABLE)
        .delete()
        .eq('id', logId)
        .eq('created_by', auth)
        .select('id')
    if (error) return errorResponse('Failed to delete', headers, 400)
    if (!data?.length) return errorResponse('Entry not found or not yours to delete', headers, 404)
    return jsonResponse({ success: true }, headers)
}
