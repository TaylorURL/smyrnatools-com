const ROLES_TABLE = 'users_roles'
const ROLE_SAVE_ATTEMPTS = 5

const permissionList = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []

/** The array as Postgres writes it, to compare a `text[]` column with. */
const toArrayLiteral = (items: string[]) => `{${items.map((item) => JSON.stringify(item)).join(',')}}`

/** Saves a role. `permissionChange` (`{ add, remove }`) is applied to the list saved now, and written only while that
 *  list is as it was read, so two saves at once both count. Without it, `updates` is written as sent. */
export async function saveRole(
    supabase: any,
    roleId: string,
    updates: any,
    permissionChange: any
): Promise<{ error: any }> {
    if (permissionChange) {
        const add = permissionList(permissionChange.add)
        const remove = permissionList(permissionChange.remove)
        for (let attempt = 0; attempt < ROLE_SAVE_ATTEMPTS; attempt += 1) {
            const { data: role } = await supabase.from(ROLES_TABLE).select('permissions').eq('id', roleId).maybeSingle()
            if (!role) break
            const saved = permissionList(role.permissions)
            const kept = saved.filter((permission) => !remove.includes(permission))
            const permissions = [...new Set([...kept, ...add])].sort((a, b) => a.localeCompare(b))
            const { data: written, error } = await supabase
                .from(ROLES_TABLE)
                .update({ ...updates, permissions })
                .eq('id', roleId)
                .eq('permissions', toArrayLiteral(saved))
                .select('id')
            if (error) break
            if (written?.length) return { error: null }
        }
    }
    return await supabase.from(ROLES_TABLE).update(updates).eq('id', roleId)
}
