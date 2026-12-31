import { describeReplaced } from '../../utils/assets/AssetChangeUtility'
/** Requests every asset service shares. Table and column names are passed in, since asset tables differ only in
 *  names; count and history requests make one query for the whole id list. */

import {
    ensureDefaultCounts,
    filterByRegionCodes,
    type FleetItem,
    type ItemWithCounts
} from '../../utils/assets/BaseAssetUtility'
import { Database } from '../database/DatabaseService'
import APIService, { type APIResponse } from '../network/APIService'
import { UserService } from '../users/UserService'

interface ApiPostResult {
    json: Record<string, unknown>
    res: APIResponse['res']
}

interface CountMap {
    [entityId: string]: number
}

interface StatusHistoryMap {
    [entityId: string]: string
}

interface FetchWithDetailsBaseParams {
    enrichFn?: ((item: ItemWithCounts & { statusChangedAt: string | null }) => ItemWithCounts) | null
    fetchAllFn: () => Promise<FleetItem[]>
    historyTableName: string
    idColumnName: string
    plantField?: string
    regionCodes?: Set<string> | null
}

/** Attribution used when a write happens with no signed-in user to credit. */
const ANONYMOUS_USER_ID = '00000000-0000-0000-0000-000000000000'

/** The user id given, or the signed-in user if none. */
async function resolveUserId(userId?: string | null): Promise<string | null> {
    if (userId) return userId
    const user = await UserService.getCurrentUser()
    return typeof user === 'object' && user !== null ? user.id : user
}

export async function requireUserId(userId?: string | null, errorMessage = 'User ID is required'): Promise<string> {
    const resolved = await resolveUserId(userId)
    if (!resolved) throw new Error(errorMessage)
    return resolved
}

export async function resolveUserIdOrAnonymous(userId?: string | null): Promise<string> {
    return (await resolveUserId(userId)) || ANONYMOUS_USER_ID
}

// `apiPost` returns the raw result, `apiPostOrThrow` throws on an HTTP error, and
// `apiPostRequireSuccess` also throws unless the body says `success`.
export async function apiPost(endpoint: string, payload: Record<string, unknown> = {}): Promise<ApiPostResult> {
    const { json, res } = await APIService.post(endpoint, payload)
    return { json, res }
}

export async function apiPostOrThrow(
    endpoint: string,
    payload: Record<string, unknown>,
    errorMessage: string
): Promise<Record<string, unknown>> {
    const { json, res } = await apiPost(endpoint, payload)
    if (!res.ok) throw new Error((json?.error as string) || errorMessage)
    return json
}

export async function apiPostRequireSuccess(
    endpoint: string,
    payload: Record<string, unknown>,
    errorMessage: string
): Promise<true> {
    const { json, res } = await apiPost(endpoint, payload)
    if (!res.ok || json?.success !== true) throw new Error((json?.error as string) || errorMessage)
    return true
}

/** Rows per id in a child table, in one query; every id gets a number, even 0. On error, an
 *  empty map. */
export async function fetchAllCountsFromTable(
    tableName: string,
    idColumnName: string,
    entityIds: string[]
): Promise<CountMap> {
    if (!entityIds?.length) return {}
    // Comment counts are of active comments: a resolved one (by hand or by the
    // nightly three-month timeout) is history and only shows on Resolved.
    const { data, error } = await Database.from(tableName)
        .select(idColumnName)
        .in(idColumnName, entityIds)
        .is('resolved_at', null)
        .overrideTypes<Record<string, string>[], { merge: false }>()
    if (error) return {}
    const counts: CountMap = {}
    entityIds.forEach((id) => (counts[id] = 0))
    ;(data || []).forEach((row) => {
        if (row[idColumnName]) counts[row[idColumnName]] = (counts[row[idColumnName]] || 0) + 1
    })
    return counts
}

/** Open issues per id (open until `time_completed` is set), filled and failing like the helper
 *  above. */
export async function fetchAllOpenIssueCountsFromTable(
    tableName: string,
    idColumnName: string,
    entityIds: string[]
): Promise<CountMap> {
    if (!entityIds?.length) return {}
    const { data, error } = await Database.from(tableName)
        .select(`${idColumnName}, time_completed`)
        .in(idColumnName, entityIds)
        .overrideTypes<Record<string, string | null>[], { merge: false }>()
    if (error) return {}
    const counts: CountMap = {}
    entityIds.forEach((id) => (counts[id] = 0))
    ;(data || []).forEach((row) => {
        const entityId = row[idColumnName]
        if (entityId && !row.time_completed) {
            counts[entityId] = (counts[entityId] || 0) + 1
        }
    })
    return counts
}

/** Latest status change per id as an ISO time (rows come newest first; the first per id wins).
 *  Ids that never changed status are missing. */
export async function fetchStatusHistoryMap(
    historyTableName: string,
    idColumnName: string,
    entityIds: string[]
): Promise<StatusHistoryMap> {
    if (!entityIds?.length) return {}
    const statusHistoryMap: StatusHistoryMap = {}
    try {
        const { data: statusHistory } = await Database.from(historyTableName)
            .select(`${idColumnName}, changed_at`)
            .eq('field_name', 'status')
            .in(idColumnName, entityIds)
            .order('changed_at', { ascending: false })
            .overrideTypes<Record<string, string>[], { merge: false }>()
        if (statusHistory) {
            for (const entry of statusHistory) {
                if (!statusHistoryMap[entry[idColumnName]]) {
                    statusHistoryMap[entry[idColumnName]] = entry.changed_at
                }
            }
        }
    } catch (error) {
        console.error(`Failed to fetch status history from ${historyTableName}:`, error)
    }
    return statusHistoryMap
}

/** The shared list load: rows with `statusChangedAt` (or creation time), counts, `enrichFn`, then
 *  the region filter. A failed fetch gives an empty list so other asset types still load. */
export async function fetchWithDetailsBase({
    enrichFn = null,
    fetchAllFn,
    historyTableName,
    idColumnName,
    plantField = 'assignedPlant',
    regionCodes = null
}: FetchWithDetailsBaseParams): Promise<ItemWithCounts[]> {
    const base = await fetchAllFn().catch(() => [])
    const safeBase = Array.isArray(base) ? base : []
    const entityIds = safeBase.map((item) => item.id).filter(Boolean)
    const statusHistoryMap = await fetchStatusHistoryMap(historyTableName, idColumnName, entityIds)
    const processed = safeBase.map((item) => {
        const enriched = ensureDefaultCounts({
            ...item,
            statusChangedAt: statusHistoryMap[item.id] || item.createdAt || null
        })
        return enrichFn ? enrichFn(enriched as ItemWithCounts & { statusChangedAt: string | null }) : enriched
    })
    return filterByRegionCodes(processed, regionCodes, plantField)
}

/** Tells the person when their save replaced a newer change. It waits a turn, so the page finishes its own update. */
export function notifyReplaced(columns?: string[]) {
    if (columns?.length) setTimeout(() => alert(describeReplaced(columns)), 0)
}
