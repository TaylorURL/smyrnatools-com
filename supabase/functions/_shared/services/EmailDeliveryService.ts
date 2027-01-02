// @ts-ignore
import { DEFAULT_FROM_EMAIL, DEFAULT_FROM_NAME } from '../constants/EmailConstants.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { filterRecipients, getDebugWhitelist, normalizeRecipients } from '../utils/EmailRecipientUtility.ts'

const RESEND_API_URL = 'https://api.resend.com/emails'

type Recipient = { email: string; name?: string }
type EmailMessage = {
    subject: string
    html: string
    text?: string
    fromName?: string
    to: Recipient[]
    cc?: Recipient[]
    bcc?: Recipient[]
    attachments?: Array<{ content: string; filename: string }>
}
type EmailOutcome = { sent: boolean; messageId?: string; reason?: string; status?: number }

/** An address as Resend takes it. The name is quoted, so a comma in it can't split the address in two. */
function formatAddress({ email, name }: Recipient): string {
    const safeName = name?.replace(/["\\\r\n<>]/g, '').trim()
    return safeName ? `"${safeName}" <${email}>` : email
}

/** Posts one email to Resend. Never throws: a refusal or a network fault comes back as `sent: false`.
 *  The sending address is fixed, because the key could send as anyone at that domain. */
export async function postEmail(message: EmailMessage): Promise<EmailOutcome> {
    const { subject, html, text, fromName, to, cc, bcc, attachments } = message
    const apiKey = Deno.env.get('RESEND_API_KEY')
    if (!apiKey) return { sent: false, reason: 'Email service not configured' }
    try {
        const response = await fetch(RESEND_API_URL, {
            method: 'POST',
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                from: formatAddress({ email: DEFAULT_FROM_EMAIL, name: fromName || DEFAULT_FROM_NAME }),
                to: to.map(formatAddress),
                subject,
                html,
                ...(text ? { text } : {}),
                ...(cc?.length ? { cc: cc.map(formatAddress) } : {}),
                ...(bcc?.length ? { bcc: bcc.map(formatAddress) } : {}),
                ...(attachments?.length
                    ? { attachments: attachments.map(({ content, filename }) => ({ content, filename })) }
                    : {})
            })
        })
        const body = await response.json().catch(() => null)
        if (!response.ok) {
            console.error(`Resend error (${response.status}):`, body?.name, body?.message)
            return { sent: false, status: response.status, reason: body?.message || `Resend ${response.status}` }
        }
        return { sent: true, messageId: body?.id }
    } catch (error) {
        console.error('Resend could not be reached:', error)
        return { sent: false, reason: 'Resend could not be reached' }
    }
}

/** Sends one email, removing addresses repeated across to, cc and bcc so nobody gets it twice. */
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
    // Debug redirect is handled upstream (notify-report-submitted) — no filtering here.

    // Deduplicate within and across all recipient lists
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

    const { sent, reason } = await postEmail({
        subject,
        html,
        text,
        to: toList,
        cc: ccList,
        bcc: bccList,
        attachments
    })
    if (!sent) return { success: false, sent: false, reason }

    return { success: true, sent: true, recipients: { to: toList.length, cc: ccList.length, bcc: bccList.length } }
}

/** POST /email-service/send: body { subject, html, text?, from?: { name }, to, cc?, bcc?, debug? }. */
export async function handleSendEmail(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await req.json().catch(() => null)
    if (!body) return errorResponse('Invalid request body', headers, 400)

    const { subject, html, text, from, to, cc, bcc, debug } = body
    if (!subject || !html) return errorResponse('subject and html are required', headers, 400)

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

    const { sent, messageId, reason, status } = await postEmail({
        subject,
        html,
        text,
        fromName: from?.name,
        to: toList,
        cc: ccList,
        bcc: bccList
    })
    if (!sent) return errorResponse('Failed to send email', headers, 502, { reason, mailerStatus: status })

    return jsonResponse(
        {
            success: true,
            sent: true,
            messageId,
            recipients: { to: toList.length, cc: ccList.length, bcc: bccList.length },
            debug: debugMode
        },
        headers,
        200
    )
}
