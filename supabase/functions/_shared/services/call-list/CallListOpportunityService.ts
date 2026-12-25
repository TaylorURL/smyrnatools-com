// @ts-ignore
import {
    ACCOUNTS_TABLE,
    INTERACTIONS_TABLE,
    OPPORTUNITIES_TABLE,
    VALID_STAGES_OPP
} from '../../constants/call-list/CallListConstants.ts'
// @ts-ignore
import { parseBody } from '../../utils/call-list/CallListRequestUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { requireAuthenticated } from '../SessionAuthService.ts'
// @ts-ignore
import { getAdminClient, lookupUserDisplayName } from './CallListDatabaseService.ts'

export async function listOpportunities(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const admin = getAdminClient()
    const boardMode = body?.boardMode === true || body?.openOnly === true
    let q = admin.from(OPPORTUNITIES_TABLE).select('*').order('updated_at', { ascending: false })
    if (typeof body?.accountId === 'string' && body.accountId) q = q.eq('account_id', body.accountId)
    if (typeof body?.ownerUserId === 'string' && body.ownerUserId) q = q.eq('owner_user_id', body.ownerUserId)
    if (boardMode) q = q.not('stage', 'in', '("won","lost")')
    const { data: realOpps, error } = await q
    if (error) return errorResponse('Failed to load opportunities', headers, 400, { detail: error.message })
    // Non-board-mode (e.g. account detail panel): return real rows only.
    if (!boardMode) return jsonResponse({ data: realOpps ?? [] }, headers)
    // Board mode adds suggestion cards. A failed source is logged and adds nothing.
    const openAccountIds = new Set((realOpps ?? []).map((o: any) => o.account_id).filter(Boolean))
    // Accounts with a deal won from an order aren't suggested again.
    let orderWonAccountIds = new Set<string>()
    try {
        const { data: wonRows } = await admin
            .from(OPPORTUNITIES_TABLE)
            .select('account_id')
            .eq('source', 'order')
            .eq('stage', 'won')
        if (wonRows) {
            orderWonAccountIds = new Set(wonRows.map((r: any) => r.account_id).filter(Boolean))
        }
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error('[call-list-service] opportunities-list: order-won lookup failed', msg)
    }
    // Prospect virtuals: one card per prospect account with no open opp.
    const prospectVirtuals: any[] = []
    try {
        const { data: prospects, error: prospectError } = await admin
            .from(ACCOUNTS_TABLE)
            .select('id, name, sales_rep_user_id')
            .eq('lifecycle_stage', 'prospect')
        if (prospectError) throw new Error(prospectError.message)
        for (const a of prospects ?? []) {
            if (openAccountIds.has(a.id)) continue
            prospectVirtuals.push({
                id: `virtual:prospect:${a.id}`,
                account_id: a.id,
                account_name: a.name,
                title: `Win ${a.name}`,
                stage: 'new',
                owner_user_id: a.sales_rep_user_id ?? null,
                source: 'prospect',
                virtual: true
            })
        }
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error('[call-list-service] opportunities-list: prospect virtuals failed', msg)
    }
    // Dormant virtuals: customers flagged dormant in the call-list roster.
    const dormantVirtuals: any[] = []
    try {
        const { data: rosterRows, error: rosterError } = await admin.rpc('get_call_list_roster', {
            include_active: false,
            scope: 'queue',
            p_user_id: null,
            p_plant_codes: []
        })
        if (rosterError) throw new Error(rosterError.message)
        for (const row of rosterRows ?? []) {
            if (row.lifecycle_stage !== 'customer') continue
            if (row.pouring_status !== 'dormant') continue
            if (openAccountIds.has(row.account_id)) continue
            dormantVirtuals.push({
                id: `virtual:dormant:${row.account_id}`,
                account_id: row.account_id,
                account_name: row.customer_name,
                title: `Reactivate ${row.customer_name}`,
                stage: 'new',
                owner_user_id: row.sales_rep_user_id ?? null,
                source: 'dormant',
                virtual: true
            })
        }
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error('[call-list-service] opportunities-list: dormant virtuals failed', msg)
    }
    // New-customer won virtuals: recently converted accounts without a won deal yet.
    const orderVirtuals: any[] = []
    try {
        const { data: newCustomers, error: newCustError } = await admin.rpc('get_crm_new_customer_accounts', {
            days_window: 90
        })
        if (newCustError) throw new Error(newCustError.message)
        for (const row of newCustomers ?? []) {
            if (openAccountIds.has(row.account_id)) continue
            if (orderWonAccountIds.has(row.account_id)) continue
            orderVirtuals.push({
                id: `virtual:order:${row.account_id}`,
                account_id: row.account_id,
                account_name: row.name,
                title: `New customer — ${row.name}`,
                stage: 'won',
                owner_user_id: row.sales_rep_user_id ?? null,
                source: 'order',
                virtual: true
            })
        }
    } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err)
        console.error('[call-list-service] opportunities-list: new-customer virtuals failed', msg)
    }
    return jsonResponse(
        {
            data: [...(realOpps ?? []), ...prospectVirtuals, ...dormantVirtuals, ...orderVirtuals]
        },
        headers
    )
}

export async function saveOpportunity(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const title = typeof body?.title === 'string' ? body.title.trim() : ''
    if (!title) return errorResponse('title is required', headers, 400)
    const stage = VALID_STAGES_OPP.has(body?.stage) ? body.stage : 'new'
    const admin = getAdminClient()
    const oppRow: Record<string, unknown> = {
        title,
        stage,
        owner_user_id: typeof body?.ownerUserId === 'string' ? body.ownerUserId : undefined,
        expected_close: typeof body?.expectedClose === 'string' ? body.expectedClose : undefined,
        notes: typeof body?.notes === 'string' ? body.notes : undefined,
        lost_reason: typeof body?.lostReason === 'string' ? body.lostReason : undefined
    }
    Object.keys(oppRow).forEach((k) => oppRow[k] === undefined && delete oppRow[k])
    let result
    if (typeof body?.id === 'string' && body.id) {
        result = await admin
            .from(OPPORTUNITIES_TABLE)
            .update({ ...oppRow, updated_at: new Date().toISOString() })
            .eq('id', body.id)
            .select()
            .maybeSingle()
    } else {
        const accountId = typeof body?.accountId === 'string' ? body.accountId : ''
        if (!accountId) return errorResponse('accountId is required when creating an opportunity', headers, 400)
        const createSource = typeof body?.source === 'string' ? body.source : 'manual'
        result = await admin
            .from(OPPORTUNITIES_TABLE)
            .insert({ ...oppRow, account_id: accountId, source: createSource, created_by: auth })
            .select()
            .maybeSingle()
    }
    if (result.error) return errorResponse('Failed to save opportunity', headers, 400, { detail: result.error.message })
    return jsonResponse({ data: result.data }, headers)
}

export async function moveOpportunityStage(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const id = typeof body?.id === 'string' ? body.id.trim() : ''
    if (!id) return errorResponse('id is required', headers, 400)
    if (!VALID_STAGES_OPP.has(body?.stage)) return errorResponse('valid stage is required', headers, 400)
    const stage: string = body.stage
    const admin = getAdminClient()
    const isClosedStage = stage === 'won' || stage === 'lost'
    const stageUpdate: Record<string, unknown> = {
        stage,
        updated_at: new Date().toISOString(),
        closed_at: isClosedStage ? new Date().toISOString() : null
    }
    if (stage === 'lost' && typeof body?.lostReason === 'string') {
        stageUpdate.lost_reason = body.lostReason
    }
    const { data: updatedOpp, error: updateError } = await admin
        .from(OPPORTUNITIES_TABLE)
        .update(stageUpdate)
        .eq('id', id)
        .select()
        .maybeSingle()
    if (updateError) return errorResponse('Failed to move stage', headers, 400, { detail: updateError.message })
    // Record a note interaction for the audit trail.
    const actorName = await lookupUserDisplayName(admin, auth)
    const opportunityAccountId = updatedOpp?.account_id ?? null
    if (opportunityAccountId) {
        const { data: acct } = await admin
            .from(ACCOUNTS_TABLE)
            .select('customer_num')
            .eq('id', opportunityAccountId)
            .maybeSingle()
        admin
            .from(INTERACTIONS_TABLE)
            .insert({
                account_id: opportunityAccountId,
                customer_num: acct?.customer_num ?? null,
                interaction_type: 'note',
                role_lens: 'sales',
                outcome: null,
                comment: `Opportunity moved to ${stage}`,
                occurred_at: new Date().toISOString(),
                created_by: auth,
                created_by_name: actorName
            })
            .then(({ error: noteError }) => {
                if (noteError) console.error('[call-list-service] move-stage note insert failed', noteError.message)
            })
    }
    return jsonResponse({ data: updatedOpp }, headers)
}

export async function deleteOpportunity(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const id = typeof body?.id === 'string' ? body.id.trim() : ''
    if (!id) return errorResponse('id is required', headers, 400)
    const admin = getAdminClient()
    const { error } = await admin.from(OPPORTUNITIES_TABLE).delete().eq('id', id)
    if (error) return errorResponse('Failed to delete opportunity', headers, 400, { detail: error.message })
    return jsonResponse({ success: true }, headers)
}
