// @ts-ignore
import { DEFAULT_FROM_NAME } from '../constants/EmailConstants.ts'
// @ts-ignore
import { envOrDefault } from '../utils/AuthUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { filterRecipients, getDebugWhitelist, normalizeRecipients } from '../utils/EmailRecipientUtility.ts'

const MAILERSEND_API_URL = 'https://api.mailersend.com/v1/email'

/** What MailerSend did with an email it answered 2xx for. It accepts an email it will not send too: with an
 *  `x-send-paused` header while the account is paused, or with a warning when every recipient is suppressed. */
async function readAcceptance(response: Response): Promise<{ held: string | null; messageId: string | null }> {
    const messageId = response.headers.get('x-message-id')
    if (response.headers.get('x-send-paused') === 'true') {
        return { held: 'MailerSend has paused sending for this account', messageId }
    }
    const body = await response.json().catch(() => null)
    const suppressed = (body?.warnings ?? []).find((w: any) => w?.type === 'ALL_SUPPRESSED')
    if (!suppressed) return { held: null, messageId }
    const reasons = (suppressed.recipients ?? []).flatMap((r: any) => r?.reasons ?? [])
    return { held: `MailerSend is not sending to this address: ${[...new Set(reasons)].join(', ')}`, messageId }
}

/** Sends one email through MailerSend, removing addresses repeated across to, cc and bcc, which
 *  MailerSend rejects. */
export async function sendEmail({
    subject,
    html,
    text,
    toList,
    ccList = [] as Array<{ email: string; name?: string }>,
    bccList = [] as Array<{ email: string; name?: string }>,
    debugMode = false,
    attachments = [] as Array<{ content: string; filename: string; disposition?: string }>
}: {
    subject: string
    html: string
    text?: string
    toList: Array<{ email: string; name?: string }>
    ccList?: Array<{ email: string; name?: string }>
    bccList?: Array<{ email: string; name?: string }>
    debugMode?: boolean
    attachments?: Array<{ content: string; filename: string; disposition?: string }>
}): Promise<{ success: boolean; sent: boolean; reason?: string; recipients?: Record<string, number> }> {
    const mailerSendToken = Deno.env.get('MAILERSEND_API_TOKEN')
    const fromEmail = Deno.env.get('MAILERSEND_FROM_EMAIL')
    if (!mailerSendToken || !fromEmail) return { success: false, sent: false, reason: 'Email service not configured' }

    const sender = {
        email: fromEmail,
        name: envOrDefault('MAILERSEND_FROM_NAME', DEFAULT_FROM_NAME)
    }

    // Debug redirect is handled upstream (notify-report-submitted) — no filtering here.

    // Deduplicate within and across all recipient lists (MailerSend rejects any duplicates)
    const dedup = (list: Array<{ email: string; name?: string }>, seen: Set<string>) =>
        list.filter((r) => {
            const key = r.email.toLowerCase()
            if (seen.has(key)) return false
            seen.add(key)
            return true
        })
    const seen = new Set<string>()
    toList = dedup(toList, seen)
    ccList = dedup(ccList, seen)
    bccList = dedup(bccList, seen)

    if (toList.length === 0) {
        return {
            success: false,
            sent: false,
            reason: debugMode ? 'All recipients filtered out by debug whitelist' : 'No valid recipients'
        }
    }

    const payload: Record<string, unknown> = {
        from: sender,
        to: toList,
        subject,
        html,
        ...(text ? { text } : {}),
        ...(ccList.length > 0 ? { cc: ccList } : {}),
        ...(bccList.length > 0 ? { bcc: bccList } : {}),
        ...(attachments.length > 0 ? { attachments } : {})
    }

    const response = await fetch(MAILERSEND_API_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${mailerSendToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })

    if (!response.ok) {
        const errorBody = await response.text().catch(() => 'Unknown error')
        console.error(`MailerSend error (${response.status}):`, errorBody)
        return { success: false, sent: false, reason: `MailerSend ${response.status}` }
    }
    const { held, messageId } = await readAcceptance(response)
    if (held) {
        console.error(`MailerSend held email ${messageId}: ${held}`)
        return { success: false, sent: false, reason: held }
    }

    return { success: true, sent: true, recipients: { to: toList.length, cc: ccList.length, bcc: bccList.length } }
}

/** POST /email-service/send: body { subject, html, text?, from?, to, cc?, bcc?, debug? }. */
export async function handleSendEmail(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await req.json().catch(() => null)
    if (!body) return errorResponse('Invalid request body', headers, 400)

    const { subject, html, text, from, to, cc, bcc, debug } = body
    if (!subject || !html) return errorResponse('subject and html are required', headers, 400)

    const mailerSendToken = Deno.env.get('MAILERSEND_API_TOKEN')
    const defaultFromEmail = Deno.env.get('MAILERSEND_FROM_EMAIL')
    if (!mailerSendToken || !defaultFromEmail) {
        return errorResponse('Email service is not configured', headers, 500)
    }

    const sender = {
        email: from?.email || defaultFromEmail,
        name: from?.name || envOrDefault('MAILERSEND_FROM_NAME', DEFAULT_FROM_NAME)
    }

    let toList = normalizeRecipients(to)
    let ccList = normalizeRecipients(cc)
    let bccList = normalizeRecipients(bcc)

    const debugMode = debug === true
    const whitelist = getDebugWhitelist(debugMode)
    if (whitelist) {
        toList = filterRecipients(toList, whitelist)
        ccList = filterRecipients(ccList, whitelist)
        bccList = filterRecipients(bccList, whitelist)
    }

    if (toList.length === 0) {
        return jsonResponse(
            {
                success: false,
                sent: false,
                reason: debugMode
                    ? 'All recipients filtered out by debug whitelist'
                    : "No valid recipients in 'to' field"
            },
            headers,
            200
        )
    }

    const payload: Record<string, unknown> = {
        from: sender,
        to: toList,
        subject,
        html,
        ...(text ? { text } : {}),
        ...(ccList.length > 0 ? { cc: ccList } : {}),
        ...(bccList.length > 0 ? { bcc: bccList } : {})
    }

    try {
        const response = await fetch(MAILERSEND_API_URL, {
            method: 'POST',
            headers: { Authorization: `Bearer ${mailerSendToken}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        })

        if (!response.ok) {
            const errorBody = await response.text().catch(() => 'Unknown error')
            console.error(`MailerSend error (${response.status}):`, errorBody)
            return errorResponse('Failed to send email', headers, 502, { mailerStatus: response.status })
        }
        const { held, messageId } = await readAcceptance(response)
        if (held) {
            console.error(`MailerSend held email ${messageId}: ${held}`)
            return jsonResponse({ success: false, sent: false, reason: held, messageId }, headers, 200)
        }

        return jsonResponse(
            {
                success: true,
                sent: true,
                messageId,
                recipients: { to: toList.length, cc: ccList.length, bcc: bccList.length },
                debug: debugMode
            },
            headers
        )
    } catch (err) {
        console.error('Email send failed:', err)
        return errorResponse('Email delivery failed', headers, 502)
    }
}
