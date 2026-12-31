import { Database } from '../database/DatabaseService'

/** The history table of each item type, and its column with the item's ID. */
const HISTORY_TABLES = {
    equipment: ['heavy_equipment_history', 'equipment_id'],
    mixer: ['mixers_history', 'mixer_id'],
    operator: ['operators_history', 'operator_id'],
    'pickup-truck': ['pickup_trucks_history', 'truck_id'],
    tractor: ['tractors_history', 'tractor_id'],
    trailer: ['trailers_history', 'trailer_id']
}

/** An item's status changes, oldest first; null for an unknown item type. */
export async function fetchStatusChanges(itemType, itemId) {
    if (!HISTORY_TABLES[itemType]) return null
    const [table, idColumn] = HISTORY_TABLES[itemType]
    const { data } = await Database.from(table)
        .select('field_name, old_value, new_value, changed_at')
        .eq(idColumn, itemId)
        .eq('field_name', 'status')
        .order('changed_at', { ascending: true })
    return data || []
}

/** An item's five newest changes, newest first. */
export async function fetchRecentChanges(itemType, itemId) {
    const [table, idColumn] = HISTORY_TABLES[itemType]
    const { data } = await Database.from(table)
        .select('*')
        .eq(idColumn, itemId)
        .order('changed_at', { ascending: false })
        .limit(5)
    return data ?? []
}

/** Turns the operator, plant and user IDs in history rows into names. users_profiles fills in
 *  only the IDs the other lookups missed. */
export async function resolveChangeNames(historyData) {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    const uuidsToResolve = new Set()
    historyData.forEach((entry) => {
        if (entry.old_value && uuidPattern.test(entry.old_value)) uuidsToResolve.add(entry.old_value)
        if (entry.new_value && uuidPattern.test(entry.new_value)) uuidsToResolve.add(entry.new_value)
    })
    if (uuidsToResolve.size === 0) return {}
    const uuidArray = Array.from(uuidsToResolve)
    const names = {}
    try {
        const { data: operators } = await Database.from('operators')
            .select('employee_id, name')
            .in('employee_id', uuidArray)
        if (operators) {
            operators.forEach((op) => {
                names[op.employee_id] = op.name || 'Unknown Operator'
            })
        }
    } catch (e) {
        console.error('Failed to resolve operator UUIDs:', e)
    }
    try {
        const { data: plants } = await Database.from('plants').select('id, plant_name, plant_code').in('id', uuidArray)
        if (plants) {
            plants.forEach((p) => {
                names[p.id] = p.plant_name || p.plant_code || 'Unknown Plant'
            })
        }
    } catch (e) {
        console.error('Failed to resolve plant UUIDs:', e)
    }
    try {
        const { data: users } = await Database.from('users_profiles')
            .select('id, first_name, last_name')
            .in('id', uuidArray)
        if (users) {
            users.forEach((u) => {
                if (!names[u.id]) {
                    names[u.id] = `${u.first_name || ''} ${u.last_name || ''}`.trim() || 'Unknown User'
                }
            })
        }
    } catch (e) {
        console.error('Failed to resolve user profile UUIDs:', e)
    }
    return names
}
