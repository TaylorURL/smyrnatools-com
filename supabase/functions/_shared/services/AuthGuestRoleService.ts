const USERS_ROLES_TABLE = 'users_roles'
const USERS_PERMISSIONS_TABLE = 'users_permissions'
const GUEST_ROLE_NAME = 'Guest'
const GUEST_ROLE_WEIGHT = 10
const GUEST_ROLE_PERMISSIONS = ['my_account.view']

async function createGuestRole(supabase: any, now: string): Promise<string | null> {
    const { data, error } = await supabase
        .from(USERS_ROLES_TABLE)
        .insert({
            name: GUEST_ROLE_NAME,
            permissions: GUEST_ROLE_PERMISSIONS,
            weight: GUEST_ROLE_WEIGHT,
            created_at: now,
            updated_at: now
        })
        .select()
        .single()
    return error ? null : (data?.id ?? null)
}

/** Assigns the Guest role to a newly registered user, creating the role if it doesn't exist. */
export async function assignGuestRole(supabase: any, userId: string, now: string): Promise<void> {
    const { data: existingRole } = await supabase
        .from(USERS_ROLES_TABLE)
        .select('id, name')
        .eq('name', GUEST_ROLE_NAME)
        // Two first sign-ups at once can each create the role, so the oldest one is used.
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle()
    const roleId = existingRole?.id ?? (await createGuestRole(supabase, now))
    if (!roleId) return
    await supabase
        .from(USERS_PERMISSIONS_TABLE)
        .insert({ user_id: userId, role_id: roleId, created_at: now, updated_at: now })
}
