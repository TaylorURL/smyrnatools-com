// @ts-ignore
import { errorResponse, getCorsHeaders, handleOptions, jsonResponse } from '../_shared/utils/CORSUtility.ts'
// @ts-ignore
import { envOrDefault } from '../_shared/utils/AuthUtility.ts'
// @ts-ignore
import { buildThemeConfig } from '../_shared/utils/EmailThemeUtility.ts'
// @ts-ignore
import { requireAuthenticated } from '../_shared/services/SessionAuthService.ts'
// @ts-ignore
import { isInternalServiceCall } from '../_shared/utils/InternalAuthUtility.ts'
// @ts-ignore
import { handleSendEmail } from '../_shared/services/EmailDeliveryService.ts'
// @ts-ignore
import { handleNotifyReportSubmitted } from '../_shared/services/ReportSubmittedEmailService.ts'
// @ts-ignore
import { handleNotifyCommentAdded } from '../_shared/services/CommentNotificationEmailService.ts'
// @ts-ignore
import { DEFAULT_FROM_NAME, DEFAULT_FRONTEND_URL, DEFAULT_LOGO_URL } from '../_shared/constants/EmailConstants.ts'

Deno.serve(async (req) => {
    const origin = req.headers.get('origin')
    if (req.method === 'OPTIONS') return handleOptions(origin)
    const headers = getCorsHeaders(origin)

    const url = new URL(req.url)
    const endpoint = url.pathname.split('/').pop()

    // Other services may call with the internal token; everyone else needs a session.
    if (!isInternalServiceCall(req)) {
        const auth = await requireAuthenticated(null, req, headers)
        if (auth instanceof Response) return auth
    }

    switch (endpoint) {
        case 'send':
            return await handleSendEmail(req, headers)

        case 'notify-report-submitted':
            return await handleNotifyReportSubmitted(req, headers)

        case 'notify-comment-added':
            return await handleNotifyCommentAdded(req, headers)

        /** POST /email-service/template-context: the theme, logo and app URL for email templates. */
        case 'template-context': {
            return jsonResponse(
                {
                    theme: buildThemeConfig(),
                    logoUrl: envOrDefault('LOGO_URL', DEFAULT_LOGO_URL),
                    frontendUrl: envOrDefault('FRONTEND_URL', DEFAULT_FRONTEND_URL),
                    fromName: envOrDefault('MAILERSEND_FROM_NAME', DEFAULT_FROM_NAME)
                },
                headers
            )
        }

        default:
            return errorResponse('Invalid endpoint', headers, 404)
    }
})
