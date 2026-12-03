/** Helpers every asset service shares. Table and column names are passed in, since asset tables
 *  differ only in names; count and history helpers make one query for the whole id list. */

import { Database } from '../../services/database/DatabaseService'
import { UserService } from '../../services/users/UserService'
import APIUtility, { type APIResponse } from '../network/APIUtility'

interface EntityWithId {
    id: string
    [key: string]: unknown
}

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

interface ItemWithCounts {
    commentsCount: number
    openIssuesCount: number
    [key: string]: unknown
}

interface FleetItem extends Record<string, unknown> {
    id: string
    createdAt?: string
    status?: string
    assignedOperator?: string | number | null
}

interface FetchWithDetailsBaseParams {
    enrichFn?: ((item: ItemWithCounts & { statusChangedAt: string | null }) => ItemWithCounts) | null
    fetchAllFn: () => Promise<FleetItem[]>
    historyTableName: string
    idColumnName: string
    plantField?: string
    regionCodes?: Set<string> | null
}

/** Resolves an entity object or raw ID string to its `id` property. */
const resolveEntityId = (entityOrId: EntityWithId | string): string =>
    typeof entityOrId === 'object' && entityOrId?.id ? entityOrId.id : (entityOrId as string)

/** Resolves an entity to its ID, throwing if falsy. */
export const requireEntityId = (entityOrId: EntityWithId | string | null | undefined, label = 'ID'): string => {
    if (!entityOrId) throw new Error(`${label} is required`)
    return resolveEntityId(entityOrId)
}

/** Attribution used when a write happens with no signed-in user to credit. */
const ANONYMOUS_USER_ID = '00000000-0000-0000-0000-000000000000'
const VALID_SEVERITIES = ['Low', 'Medium', 'High'] as const
type Severity = (typeof VALID_SEVERITIES)[number]
const DEFAULT_SEVERITY: Severity = 'Medium'

export { resolveEntityId }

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

/** Uppercases the VIN in place so lookups match, and returns the same object. */
export function uppercaseVin<T extends Record<string, unknown>>(entity: T): T {
    if (entity && typeof entity === 'object' && 'vin' in entity && entity.vin) {
        ;(entity as Record<string, unknown>).vin = (entity.vin as string).toUpperCase()
    }
    return entity
}

// `apiPost` returns the raw result, `apiPostOrThrow` throws on an HTTP error, and
// `apiPostRequireSuccess` also throws unless the body says `success`.
export async function apiPost(endpoint: string, payload: Record<string, unknown> = {}): Promise<ApiPostResult> {
    const { json, res } = await APIUtility.post(endpoint, payload)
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

function ensureDefaultCounts(item: Record<string, unknown>): ItemWithCounts {
    return {
        ...item,
        commentsCount: typeof item.commentsCount === 'number' ? item.commentsCount : 0,
        openIssuesCount: typeof item.openIssuesCount === 'number' ? item.openIssuesCount : 0
    }
}

/** Keeps items whose plant is in `regionCodes`. Null keeps all; an empty set keeps none. */
export function filterByRegionCodes<T extends Record<string, unknown>>(
    items: T[],
    regionCodes: Set<string> | null | undefined,
    plantField = 'assignedPlant'
): T[] {
    if (!regionCodes) return items
    return items.filter((item) =>
        regionCodes.has(
            String(item[plantField] || '')
                .trim()
                .toUpperCase()
        )
    )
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

/** camelCase field to snake_case column. Names that already have an underscore are kept. */
export function toSnakeCase(fieldName: string): string {
    return fieldName.includes('_') ? fieldName : fieldName.replace(/([A-Z])/g, '_$1').toLowerCase()
}

/** Coerces an issue severity to one the UI can render, defaulting anything
 *  unrecognized to Medium. */
export function normalizeSeverity(severity: string): Severity {
    return (VALID_SEVERITIES as readonly string[]).includes(severity) ? (severity as Severity) : DEFAULT_SEVERITY
}

/** Values that appear more than once (like duplicate truck numbers or VINs), ignoring blanks. */
export function getDuplicateFieldValues<T>(items: T[], fieldExtractor: (item: T) => string | null): Set<string> {
    const counts = new Map<string, number>()
    for (const item of items) {
        const key = fieldExtractor(item)
        if (!key) continue
        counts.set(key, (counts.get(key) || 0) + 1)
    }
    const duplicates = new Set<string>()
    counts.forEach((count, key) => {
        if (count > 1) duplicates.add(key)
    })
    return duplicates
}

/** True when there is no operator. "None" comes as missing, 0, "0" or "null", so always check
 *  through here. */
export function hasNoOperator(item: FleetItem): boolean {
    return (
        !item.assignedOperator ||
        item.assignedOperator === '0' ||
        item.assignedOperator === 0 ||
        item.assignedOperator === null ||
        item.assignedOperator === 'null'
    )
}
