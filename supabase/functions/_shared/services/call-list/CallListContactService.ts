// @ts-ignore
import { ACCOUNTS_TABLE, CONTACTS_TABLE } from '../../constants/call-list/CallListConstants.ts'
// @ts-ignore
import { parseBody } from '../../utils/call-list/CallListRequestUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { requireAuthenticated } from '../SessionAuthService.ts'
// @ts-ignore
import { getAdminClient } from './CallListDatabaseService.ts'

/** Cuts a phone number to its ten digits (no US country code), so any way of writing it finds the
 *  same saved contact. */
function normalizePhoneDigits(input: unknown): string {
    if (typeof input !== 'string') return ''
    const digits = input.replace(/\D+/g, '')
    if (digits.length === 11 && digits.startsWith('1')) return digits.slice(1)
    return digits
}

export async function listContacts(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const customerNum = typeof body?.customerNum === 'string' ? body.customerNum.trim() : ''
    if (!customerNum) return errorResponse('customerNum is required', headers, 400)
    const admin = getAdminClient()
    const { data, error } = await admin
        .from(CONTACTS_TABLE)
        .select('*')
        .eq('customer_num', customerNum)
        .order('is_primary', { ascending: false })
        .order('updated_at', { ascending: false })
    if (error) return errorResponse('Failed to load contacts', headers, 400, { detail: error.message })
    return jsonResponse({ data: data ?? [] }, headers)
}

export async function saveContact(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const userId = auth as string
    const customerNum = typeof body?.customerNum === 'string' ? body.customerNum.trim() : ''
    const rawDisplay = typeof body?.phoneDisplay === 'string' ? body.phoneDisplay.trim() : ''
    const digits = normalizePhoneDigits(body?.phoneDigits ?? body?.phoneDisplay ?? '')
    if (!customerNum) return errorResponse('customerNum is required', headers, 400)
    if (!digits) return errorResponse('A valid phone number is required', headers, 400)
    const phoneDisplay = rawDisplay || digits
    const label = typeof body?.label === 'string' && body.label.trim() ? body.label.trim() : null
    const contactName =
        typeof body?.contactName === 'string' && body.contactName.trim() ? body.contactName.trim() : null
    const notes = typeof body?.notes === 'string' && body.notes.trim() ? body.notes.trim() : null
    const email = typeof body?.email === 'string' ? body.email : null
    const title = typeof body?.title === 'string' ? body.title : null
    const isPrimary = body?.isPrimary === true
    const isHidden = body?.isHidden === true
    const source = body?.source === 'dispatch' ? 'dispatch' : 'manual'
    const admin = getAdminClient()
    // Resolve account_id from customer_num when not supplied directly.
    let accountId: string | null = typeof body?.accountId === 'string' ? body.accountId : null
    if (!accountId && customerNum) {
        const { data: acct } = await admin
            .from(ACCOUNTS_TABLE)
            .select('id')
            .eq('customer_num', customerNum)
            .maybeSingle()
        accountId = acct?.id ?? null
    }
    // Enforce a single visible primary per customer — clear the
    // flag on any other rows before upserting this one as primary.
    if (isPrimary && !isHidden) {
        const { error: clearError } = await admin
            .from(CONTACTS_TABLE)
            .update({ is_primary: false, updated_by: userId })
            .eq('customer_num', customerNum)
            .neq('phone_digits', digits)
        if (clearError) {
            return errorResponse('Failed to update primary', headers, 400, { detail: clearError.message })
        }
    }
    const { data, error } = await admin
        .from(CONTACTS_TABLE)
        .upsert(
            {
                customer_num: customerNum,
                account_id: accountId,
                phone_digits: digits,
                phone_display: phoneDisplay,
                label,
                contact_name: contactName,
                email,
                title,
                is_primary: isPrimary,
                is_hidden: isHidden,
                source,
                notes,
                created_by: userId,
                updated_by: userId
            },
            { onConflict: 'customer_num,phone_digits' }
        )
        .select('*')
        .single()
    if (error) return errorResponse('Failed to save contact', headers, 400, { detail: error.message })
    if (data.is_primary && !data.is_hidden) await keepOnePrimary(admin, customerNum, userId)
    return jsonResponse({ data }, headers)
}

/** Two contacts made primary at the same moment both pass the clearing step, so every save that ends with more than
 *  one keeps the same one: the lowest ID. */
async function keepOnePrimary(admin: any, customerNum: string, userId: string): Promise<void> {
    const { data: primaries } = await admin
        .from(CONTACTS_TABLE)
        .select('id')
        .eq('customer_num', customerNum)
        .eq('is_primary', true)
        .order('id')
    if (!primaries || primaries.length < 2) return
    await admin
        .from(CONTACTS_TABLE)
        .update({ is_primary: false, updated_by: userId })
        .eq('customer_num', customerNum)
        .neq('id', primaries[0].id)
}

export async function deleteContact(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await parseBody(req)
    const auth = await requireAuthenticated(null, req, headers, body)
    if (auth instanceof Response) return auth
    const userId = auth as string
    const customerNum = typeof body?.customerNum === 'string' ? body.customerNum.trim() : ''
    const digits = normalizePhoneDigits(body?.phoneDigits ?? body?.phoneDisplay ?? '')
    if (!customerNum) return errorResponse('customerNum is required', headers, 400)
    if (!digits) return errorResponse('phoneDigits is required', headers, 400)
    const admin = getAdminClient()
    // Rows from dispatch are hidden so they don't come back; manual rows are deleted.
    const { data: existing } = await admin
        .from(CONTACTS_TABLE)
        .select('id, source')
        .eq('customer_num', customerNum)
        .eq('phone_digits', digits)
        .maybeSingle()
    if (existing?.source === 'dispatch') {
        const { data, error } = await admin
            .from(CONTACTS_TABLE)
            .update({ is_hidden: true, is_primary: false, updated_by: userId })
            .eq('id', existing.id)
            .select('*')
            .single()
        if (error) return errorResponse('Failed to hide contact', headers, 400, { detail: error.message })
        return jsonResponse({ data, action: 'hidden' }, headers)
    }
    if (existing?.id) {
        const { error } = await admin.from(CONTACTS_TABLE).delete().eq('id', existing.id)
        if (error) return errorResponse('Failed to delete contact', headers, 400, { detail: error.message })
        return jsonResponse({ success: true, action: 'deleted' }, headers)
    }
    // No row yet — caller is hiding an auto-populated dispatch
    // entry that's never been persisted. Insert a hidden stub.
    const phoneDisplay =
        typeof body?.phoneDisplay === 'string' && body.phoneDisplay.trim() ? body.phoneDisplay.trim() : digits
    const { data, error } = await admin
        .from(CONTACTS_TABLE)
        .insert({
            customer_num: customerNum,
            phone_digits: digits,
            phone_display: phoneDisplay,
            is_hidden: true,
            source: 'dispatch',
            created_by: userId,
            updated_by: userId
        })
        .select('*')
        .single()
    if (error) return errorResponse('Failed to hide contact', headers, 400, { detail: error.message })
    return jsonResponse({ data, action: 'hidden' }, headers)
}
