// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.45.4'

// @ts-ignore
import { PROFILES_TABLE } from '../../constants/call-list/CallListConstants.ts'

export function getAdminClient(): any {
    return createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    )
}

export async function lookupUserDisplayName(admin: any, userId: string): Promise<string | null> {
    // Names are in `users_profiles`, not `users`. A null here is saved to `created_by_name`.
    const { data, error } = await admin
        .from(PROFILES_TABLE)
        .select('first_name, last_name')
        .eq('id', userId)
        .maybeSingle()
    if (error || !data) return null
    const first = typeof data.first_name === 'string' ? data.first_name.trim() : ''
    const last = typeof data.last_name === 'string' ? data.last_name.trim() : ''
    const combined = [first, last].filter(Boolean).join(' ').trim()
    return combined || null
}
