/** Pure helpers every asset service shares. */

interface EntityWithId {
    id: string
    [key: string]: unknown
}

export interface ItemWithCounts {
    commentsCount: number
    openIssuesCount: number
    [key: string]: unknown
}

export interface FleetItem extends Record<string, unknown> {
    id: string
    createdAt?: string
    status?: string
    assignedOperator?: string | number | null
}

/** Resolves an entity object or raw ID string to its `id` property. */
const resolveEntityId = (entityOrId: EntityWithId | string): string =>
    typeof entityOrId === 'object' && entityOrId?.id ? entityOrId.id : (entityOrId as string)

/** Resolves an entity to its ID, throwing if falsy. */
export const requireEntityId = (entityOrId: EntityWithId | string | null | undefined, label = 'ID'): string => {
    if (!entityOrId) throw new Error(`${label} is required`)
    return resolveEntityId(entityOrId)
}

const VALID_SEVERITIES = ['Low', 'Medium', 'High'] as const
type Severity = (typeof VALID_SEVERITIES)[number]
const DEFAULT_SEVERITY: Severity = 'Medium'

export { resolveEntityId }

/** Uppercases the VIN in place so lookups match, and returns the same object. */
export function uppercaseVin<T extends Record<string, unknown>>(entity: T): T {
    if (entity && typeof entity === 'object' && 'vin' in entity && entity.vin) {
        ;(entity as Record<string, unknown>).vin = (entity.vin as string).toUpperCase()
    }
    return entity
}

export function ensureDefaultCounts(item: Record<string, unknown>): ItemWithCounts {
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
