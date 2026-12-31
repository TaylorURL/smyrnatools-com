/** Pure helpers for asset requests: reads the body, cleans field values and finds what changed. */

export function nowIso(): string {
    return new Date().toISOString()
}

export function toDbTimestamp(v: any): string | null {
    if (!v) return null
    if (typeof v === 'string') return v
    if (v instanceof Date) return v.toISOString()
    return null
}

export async function parseBody(req: Request): Promise<any> {
    try {
        return await req.json()
    } catch {
        return {}
    }
}

export function normalize(field: string, value: any): any {
    if (value === undefined || value === null) return null
    const f = String(field || '').toLowerCase()
    let v: any = value
    if (typeof v === 'string') v = v.trim()
    if (v === '') return null
    if (f.includes('date')) {
        const d = new Date(v)
        return isNaN(d.getTime()) ? String(v) : d.toISOString().split('T')[0]
    }
    if (f.includes('rating') || f.includes('hours') || f.includes('mileage') || f.includes('year')) {
        const n = Number(v)
        return Number.isFinite(n) ? n : v
    }
    if (f.startsWith('has_') || f.startsWith('is_') || f.includes('verification')) {
        if (v === true || v === 'true' || v === 1 || v === '1') return true
        if (v === false || v === 'false' || v === 0 || v === '0') return false
    }
    if (f.startsWith('assigned_') || f.endsWith('_id') || f.includes('operator') || f.includes('tractor')) {
        if (v === '0' || v === 0) return null
    }
    return v
}

export function normalizeYear(raw: any): number | null {
    const y = normalize('year', raw)
    return y != null && Number.isFinite(Number(y)) ? Number(y) : null
}

export function buildCountMap(rows: any[], idKey: string): Record<string, number> {
    const map: Record<string, number> = {}
    for (const row of rows || []) {
        const id = (row as any)[idKey]
        map[id] = (map[id] || 0) + 1
    }
    return map
}

export function buildLatestMap(rows: any[], idKey: string, dateKey = 'changed_at'): Record<string, string> {
    const map: Record<string, string> = {}
    for (const h of rows || []) {
        const id = (h as any)[idKey]
        if (!map[id]) map[id] = (h as any)[dateKey]
    }
    return map
}

export function computeDiffs(
    current: Record<string, any>,
    apiData: Record<string, any>,
    fields: string[],
    idKey: string,
    idValue: string,
    userId: string,
    normalizeFn: (field: string, value: any) => any = normalize
): Array<Record<string, any>> {
    const diffs: Array<Record<string, any>> = []
    for (const field of fields) {
        const b = normalizeFn(field, current[field])
        const a = normalizeFn(field, apiData[field])
        if (b !== a)
            diffs.push({
                [idKey]: idValue,
                field_name: field,
                old_value: b != null ? String(b) : null,
                new_value: a != null ? String(a) : null,
                changed_at: nowIso(),
                changed_by: userId
            })
    }
    return diffs
}

export function decodeBase64ToUint8Array(base64: string): Uint8Array {
    const binaryStr = atob(base64)
    const bytes = new Uint8Array(binaryStr.length)
    for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i)
    return bytes
}

/** True when two column values mean the same: empty text and null, a number and its text, or one moment written in
 *  two ways. */
export function isSameColumnValue(a: any, b: any): boolean {
    const left = a === '' ? null : (a ?? null)
    const right = b === '' ? null : (b ?? null)
    if (left === null || right === null) return left === right
    if (typeof left === 'number' || typeof right === 'number') return Number(left) === Number(right)
    const time = (value: any) =>
        typeof value === 'string' && /^\d{4}-\d{2}-\d{2}([T ]|$)/.test(value)
            ? Date.parse(value.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'))
            : NaN
    if (time(left) === time(right)) return true
    return JSON.stringify(left) === JSON.stringify(right)
}

/** The columns where a save replaces a value someone else wrote after the page loaded `previous`. */
export function replacedColumns(
    previous: Record<string, any> | null | undefined,
    current: Record<string, any>,
    next: Record<string, any>
): string[] {
    return Object.keys(previous ?? {}).filter(
        (column) =>
            !column.startsWith('updated_') &&
            column in current &&
            column in next &&
            !isSameColumnValue(previous![column], current[column]) &&
            !isSameColumnValue(next[column], current[column])
    )
}
