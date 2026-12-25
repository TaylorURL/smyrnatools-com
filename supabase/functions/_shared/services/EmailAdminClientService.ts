// @ts-ignore
import { createClient } from 'npm:@supabase/supabase-js@2.55.0'

/** Creates a Supabase admin client using service role key. */
export function createAdminClient() {
    return createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY')!
    )
}
