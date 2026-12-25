// @ts-ignore
import {
    ACCOUNTS_TABLE,
    CONTACTS_TABLE,
    INTERACTIONS_TABLE,
    VALID_STAGES
} from '../../constants/call-list/CallListConstants.ts'
// @ts-ignore
import { parseBody } from '../../utils/call-list/CallListRequestUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { requireAuthenticated } from '../SessionAuthService.ts'
// @ts-ignore
import { getAdminClient } from './CallListDatabaseService.ts'

export async function loadAccount(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const accountId = typeof body?.accountId === 'string' ? body.accountId : ''
    if (!accountId) return errorResponse('accountId is required', headers, 400)
    const admin = getAdminClient()
    const [acct, contacts, interactions] = await Promise.all([
        admin.from(ACCOUNTS_TABLE).select('*').eq('id', accountId).maybeSingle(),
        admin
            .from(CONTACTS_TABLE)
            .select('*')
            .eq('account_id', accountId)
            .order('is_primary', { ascending: false })
            .order('updated_at', { ascending: false }),
        admin
            .from(INTERACTIONS_TABLE)
            .select('*')
            .eq('account_id', accountId)
            .order('occurred_at', { ascending: false })
            .limit(100)
    ])
    if (acct.error || !acct.data) return errorResponse('Account not found', headers, 404)
    return jsonResponse(
        {
            data: {
                account: acct.data,
                contacts: contacts.data ?? [],
                interactions: interactions.data ?? []
            }
        },
        headers
    )
}

export async function saveAccount(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    if (!name) return errorResponse('name is required', headers, 400)
    const stage = VALID_STAGES.has(body?.lifecycleStage) ? body.lifecycleStage : 'prospect'
    const admin = getAdminClient()
    const row: Record<string, unknown> = {
        name,
        lifecycle_stage: stage,
        updated_by: auth,
        tags: Array.isArray(body?.tags) ? body.tags : undefined,
        phone: typeof body?.phone === 'string' ? body.phone : undefined,
        notes: typeof body?.notes === 'string' ? body.notes : undefined,
        sales_rep_user_id: typeof body?.salesRepUserId === 'string' ? body.salesRepUserId : undefined
    }
    Object.keys(row).forEach((k) => row[k] === undefined && delete row[k])
    let result
    if (typeof body?.id === 'string' && body.id) {
        result = await admin.from(ACCOUNTS_TABLE).update(row).eq('id', body.id).select().maybeSingle()
    } else {
        result = await admin
            .from(ACCOUNTS_TABLE)
            .insert({ ...row, source: 'manual', created_by: auth })
            .select()
            .maybeSingle()
    }
    if (result.error) return errorResponse('Failed to save account', headers, 400, { detail: result.error.message })
    return jsonResponse({ data: result.data }, headers)
}

export async function bulkAssignSalesReps(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const assignments = Array.isArray(body?.assignments) ? body.assignments : []
    if (!assignments.length) return errorResponse('assignments array is required', headers, 400)
    const admin = getAdminClient()
    const matched: number[] = []
    const unmatched: unknown[] = []
    for (const assignment of assignments) {
        const repUserId = typeof assignment?.repUserId === 'string' ? assignment.repUserId : null
        if (!repUserId) {
            unmatched.push(assignment)
            continue
        }
        let accountId: string | null = null
        // Try exact customer_num match first.
        if (typeof assignment?.customerNum === 'string' && assignment.customerNum) {
            const { data: byNum } = await admin
                .from(ACCOUNTS_TABLE)
                .select('id')
                .eq('customer_num', assignment.customerNum)
                .maybeSingle()
            accountId = byNum?.id ?? null
        }
        // Fall back to case-insensitive name match.
        if (!accountId && typeof assignment?.customerName === 'string' && assignment.customerName) {
            const { data: byName } = await admin
                .from(ACCOUNTS_TABLE)
                .select('id')
                .ilike('name', assignment.customerName)
                .maybeSingle()
            accountId = byName?.id ?? null
        }
        if (!accountId) {
            unmatched.push(assignment)
            continue
        }
        await admin.from(ACCOUNTS_TABLE).update({ sales_rep_user_id: repUserId, updated_by: auth }).eq('id', accountId)
        matched.push(accountId as unknown as number)
    }
    return jsonResponse({ data: { matched: matched.length, unmatched } }, headers)
}

export async function geocodeAccounts(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const batchLimit = Number.isInteger(body?.limit) ? Math.max(1, Math.min(body.limit, 25)) : 15
    const admin = getAdminClient()
    // Fetch accounts needing geocoding (lat is null, address present).
    const { data: accounts, error: fetchError } = await admin
        .from(ACCOUNTS_TABLE)
        .select('id, address, city, state')
        .is('lat', null)
        .not('address', 'is', null)
        .neq('address', '')
        .limit(batchLimit)
    if (fetchError) {
        return errorResponse('Failed to fetch accounts', headers, 400, { detail: fetchError.message })
    }
    let geocoded = 0
    let failed = 0
    for (const account of accounts ?? []) {
        try {
            const queryParts = [account.address, account.city, account.state].filter(Boolean)
            const query = queryParts.join(', ')
            const censusUrl =
                `https://geocoding.geo.census.gov/geocoder/locations/onelineaddress` +
                `?address=${encodeURIComponent(query)}` +
                `&benchmark=Public_AR_Current&format=json`
            const controller = new AbortController()
            const timer = setTimeout(() => controller.abort(), 8000)
            let censusRes: Response
            try {
                censusRes = await fetch(censusUrl, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal
                })
            } finally {
                clearTimeout(timer)
            }
            if (!censusRes.ok) {
                failed++
                continue
            }
            const censusData = await censusRes.json()
            const matches = Array.isArray(censusData?.result?.addressMatches) ? censusData.result.addressMatches : []
            if (!matches.length) {
                failed++
                continue
            }
            const { x: lng, y: lat } = matches[0].coordinates ?? {}
            const latNum = Number(lat)
            const lngNum = Number(lng)
            if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) {
                failed++
                continue
            }
            const { error: updateError } = await admin
                .from(ACCOUNTS_TABLE)
                .update({ lat: latNum, lng: lngNum })
                .eq('id', account.id)
            if (updateError) {
                failed++
                continue
            }
            geocoded++
        } catch {
            failed++
        }
    }
    // Count how many accounts still need geocoding after this batch.
    const { count: remainingCount } = await admin
        .from(ACCOUNTS_TABLE)
        .select('id', { count: 'exact', head: true })
        .is('lat', null)
        .not('address', 'is', null)
        .neq('address', '')
    const remaining = remainingCount ?? 0
    return jsonResponse({ data: { geocoded, failed, remaining } }, headers)
}
