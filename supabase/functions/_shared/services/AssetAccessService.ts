// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'
// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { requireAuthenticated } from './SessionAuthService.ts'

// The asset functions import everything they need from this module.
export { requireAuthenticated }
// @ts-ignore
export { handleAddComment, handleDeleteComment, handleFetchComments } from './AssetCommentService.ts'
// @ts-ignore
export { handleAddHistory, handleFetchCleanlinessHistory, handleFetchHistory } from './AssetHistoryService.ts'
// @ts-ignore
export { handleAddIssue, handleCompleteIssue, handleDeleteIssue, handleFetchIssues } from './AssetIssueService.ts'
// @ts-ignore
export {
    handleFetchByField,
    handleFetchNeedingService,
    handleSearchByField,
    handleVerify,
    saveChangedColumns
} from './AssetRecordService.ts'
// @ts-ignore
export {
    buildCountMap,
    buildLatestMap,
    computeDiffs,
    decodeBase64ToUint8Array,
    normalize,
    normalizeYear,
    nowIso,
    parseBody,
    replacedColumns,
    toDbTimestamp
} from '../utils/AssetFieldUtility.ts'

/** Creates an admin client using the service role key to bypass RLS for session validation. */
function getAdminClient(): any {
    return createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )
}

const PERMISSIONS_TABLE = 'users_permissions'
const ROLES_SELECT = 'role_id, users_roles(weight)'

export async function getUserWeight(_supabase: any, userId: string): Promise<number> {
    const admin = getAdminClient()
    const { data } = await admin.from(PERMISSIONS_TABLE).select(ROLES_SELECT).eq('user_id', userId)
    if (!data?.length) return 0
    return Math.max(...data.map((d: any) => d.users_roles?.weight ?? 0))
}

const ELEVATED_WEIGHT_THRESHOLD = 75

/** Plants the caller may change: their own, extra assigned ones, and all in their regions. Users
 *  with role weight over 75 get `*`, which matches every plant. */
export async function getCallerPlantScope(userId: string): Promise<{ elevated: boolean; plants: Set<string> }> {
    const weight = await getUserWeight(null, userId)
    if (weight > ELEVATED_WEIGHT_THRESHOLD) return { elevated: true, plants: new Set<string>() }

    const admin = getAdminClient()
    const { data: profile } = await admin
        .from('users_profiles')
        .select('plant_code, additional_assigned_plants')
        .eq('id', userId)
        .maybeSingle()

    const plants = new Set<string>()
    const norm = (v: any) => (typeof v === 'string' ? v.trim().toUpperCase() : '')
    const primary = norm(profile?.plant_code)
    if (primary) plants.add(primary)
    if (Array.isArray(profile?.additional_assigned_plants)) {
        for (const p of profile.additional_assigned_plants) {
            const n = norm(p)
            if (n) plants.add(n)
        }
    }

    if (plants.size > 0) {
        const { data: regionLinks } = await admin
            .from('regions_plants')
            .select('region_id')
            .in('plant_code', Array.from(plants))
        const regionIds = Array.from(new Set((regionLinks || []).map((r: any) => r.region_id).filter(Boolean)))
        if (regionIds.length) {
            const { data: regionPlants } = await admin
                .from('regions_plants')
                .select('plant_code')
                .in('region_id', regionIds)
            for (const r of regionPlants || []) {
                const n = norm(r?.plant_code)
                if (n) plants.add(n)
            }
        }
    }

    return { elevated: false, plants }
}

/** Checks the caller may change an asset at this plant: null if allowed, else a 403. A null plant
 *  is allowed only for elevated users. */
export async function requireAssetAccess(
    userId: string,
    plantCode: string | null | undefined,
    headers: Record<string, string>
): Promise<Response | null> {
    const scope = await getCallerPlantScope(userId)
    if (scope.elevated) return null
    const normalized = typeof plantCode === 'string' ? plantCode.trim().toUpperCase() : ''
    if (!normalized) return errorResponse('Forbidden: this asset has no plant assignment', headers, 403)
    if (!scope.plants.has(normalized))
        return errorResponse("Forbidden: you don't have access to this asset's plant", headers, 403)
    return null
}

export async function handleDelete(
    supabase: any,
    body: any,
    req: Request,
    mainTable: string,
    historyTable: string,
    historyIdKey: string,
    entityLabel: string,
    headers: Record<string, string>,
    options?: { idColumn?: string; plantColumn?: string }
): Promise<Response> {
    const auth = await requireAuthenticated(supabase, req, headers, body)
    if (auth instanceof Response) return auth
    const idColumn = options?.idColumn ?? 'id'
    const plantColumn = options?.plantColumn ?? 'assigned_plant'
    const id = typeof body?.id === 'string' ? body.id : null
    if (!id) return errorResponse(`${entityLabel} ID is required`, headers, 400)
    const { data: entity } = await supabase
        .from(mainTable)
        .select(`${idColumn}, ${plantColumn}`)
        .eq(idColumn, id)
        .maybeSingle()
    if (!entity) return errorResponse(`${entityLabel} not found`, headers, 404)
    const accessErr = await requireAssetAccess(auth, (entity as any)[plantColumn], headers)
    if (accessErr) return accessErr
    const { error: hErr } = await supabase.from(historyTable).delete().eq(historyIdKey, id)
    if (hErr) return errorResponse('Operation failed', headers, 400)
    const { error } = await supabase.from(mainTable).delete().eq(idColumn, id)
    if (error) return errorResponse('Operation failed', headers, 400)
    return jsonResponse({ success: true }, headers)
}
