// @ts-ignore
import { USERS_TABLE } from '../constants/AuthConstants.ts'
// @ts-ignore
import { nowISO } from '../utils/AuthUtility.ts'

/** True when an account other than `userId` has this email. */
export async function isEmailTaken(supabase: any, userId: string, email: string): Promise<boolean> {
    const { data } = await supabase.from(USERS_TABLE).select('id').eq('email', email).neq('id', userId).limit(1)
    return !!data?.length
}

/** Gives the user this email unless another account has it. It looks again after the write, so two accounts asking
 *  at the same moment never both keep it. */
export async function changeEmail(
    supabase: any,
    userId: string,
    email: string
): Promise<'failed' | 'saved' | 'taken'> {
    if (await isEmailTaken(supabase, userId, email)) return 'taken'
    const { data: before } = await supabase.from(USERS_TABLE).select('email').eq('id', userId).maybeSingle()
    if (!before) return 'failed'
    const { error } = await supabase.from(USERS_TABLE).update({ email, updated_at: nowISO() }).eq('id', userId)
    if (error) return 'failed'
    if (before.email === email || !(await isEmailTaken(supabase, userId, email))) return 'saved'
    await supabase
        .from(USERS_TABLE)
        .update({ email: before.email, updated_at: nowISO() })
        .eq('id', userId)
        .eq('email', email)
    return 'taken'
}
