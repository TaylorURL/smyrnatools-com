// @ts-ignore
import { describeLatestRelease, downloadLatestRelease } from '../_shared/services/extensions/ExtensionReleaseService.ts'
// @ts-ignore
import { errorResponse, getCorsHeaders, handleOptions } from '../_shared/utils/CORSUtility.ts'

Deno.serve(async (req) => {
    const origin = req.headers.get('origin')
    if (req.method === 'OPTIONS') return handleOptions(origin)
    const headers = { ...getCorsHeaders(origin), 'Cache-Control': 'private, no-store' }
    try {
        // Awaited, so a rejection is answered by the catch below.
        switch (new URL(req.url).pathname.split('/').pop()) {
            case 'latest':
                return await describeLatestRelease(req, headers)
            case 'download':
                return await downloadLatestRelease(req, headers)
            default:
                return errorResponse('Not found', headers, 404)
        }
    } catch (error) {
        console.error('[extension-service]', error)
        return errorResponse('Internal server error', headers, 500)
    }
})
