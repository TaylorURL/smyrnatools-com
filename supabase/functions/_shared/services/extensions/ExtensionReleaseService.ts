// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import {
    canDownloadExtension,
    pickLatestRelease,
    type ReleaseFile,
    releaseVersion
} from '../../utils/extensions/ExtensionReleaseUtility.ts'
// @ts-ignore
import { requireAuthenticated } from '../SessionAuthService.ts'

/** A private bucket only the service role can read. Adding a newer zip to it is the whole release. */
const RELEASES_BUCKET = 'extension-releases'

/** Only the service role can read the bucket, so there is no fallback to the anon key. */
function getAdminClient(): any {
    return createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '')
}

/** Null when the caller is signed in with a role that opens the app, else the refusal. */
async function refuseOutsiders(admin: any, req: Request, headers: Record<string, string>): Promise<Response | null> {
    const auth = await requireAuthenticated(null, req, headers)
    if (auth instanceof Response) return auth
    const { data, error } = await admin.from('users_permissions').select('users_roles(name)').eq('user_id', auth)
    if (error) throw new Error(error.message)
    const roleNames = (data ?? []).map((row: any) => row.users_roles?.name ?? '')
    return canDownloadExtension(roleNames) ? null : errorResponse('Forbidden', headers, 403)
}

async function findLatestRelease(admin: any): Promise<ReleaseFile | null> {
    const { data, error } = await admin.storage
        .from(RELEASES_BUCKET)
        .list('', { limit: 1000, sortBy: { column: 'created_at', order: 'desc' } })
    if (error) throw new Error(error.message)
    return pickLatestRelease(data ?? [])
}

export async function describeLatestRelease(req: Request, headers: Record<string, string>): Promise<Response> {
    const admin = getAdminClient()
    const refusal = await refuseOutsiders(admin, req, headers)
    if (refusal) return refusal
    const release = await findLatestRelease(admin)
    if (!release) return errorResponse('No release found', headers, 404)
    return jsonResponse(
        {
            fileName: release.name,
            releasedAt: release.created_at ?? null,
            size: release.metadata?.size ?? null,
            version: releaseVersion(release.name)
        },
        headers
    )
}

/** Sends the zip itself. A signed link would open for anyone it was passed to. */
export async function downloadLatestRelease(req: Request, headers: Record<string, string>): Promise<Response> {
    const admin = getAdminClient()
    const refusal = await refuseOutsiders(admin, req, headers)
    if (refusal) return refusal
    const release = await findLatestRelease(admin)
    if (!release) return errorResponse('No release found', headers, 404)
    const { data, error } = await admin.storage.from(RELEASES_BUCKET).download(release.name)
    if (error || !data) throw new Error(error?.message ?? 'The release could not be read')
    return new Response(data, {
        headers: {
            ...headers,
            'Content-Disposition': `attachment; filename="${release.name}"`,
            'Content-Type': 'application/zip'
        }
    })
}
