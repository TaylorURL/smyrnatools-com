// @ts-ignore
import { USERS_TABLE } from '../constants/AuthConstants.ts'
// @ts-ignore
import { nowISO } from '../utils/AuthUtility.ts'

/** True when an account other than `userId` has this email. */
export async function isEmailTaken(supabase: any, userId: string, email: string): Promise<boolean> {
    const { data } = await supabase.from(USERS_TABLE).select('id').eq('email', email).neq('id', userId).limit(1)
    return !!data?.length
}

/** True when another account took this email before `userId` did at `takenAt`. Of two accounts taking it at once only
 *  the later one is told so, and never both. */
export async function isEmailTakenEarlier(
    supabase: any,
    userId: string,
    email: string,
    takenAt: string
): Promise<boolean> {
    const { data } = await supabase.from(USERS_TABLE).select('id, updated_at').eq('email', email).neq('id', userId)
    const mine = Date.parse(takenAt)
    return (data ?? []).some((other: any) => {
        const theirs = other.updated_at ? Date.parse(other.updated_at) : 0
        return theirs < mine || (theirs === mine && other.id < userId)
    })
}

/** Gives the user this email unless another account has it. It looks again after the write, for an account that took
 *  it in between. An email that is already the user's own is never refused. */
export async function changeEmail(supabase: any, userId: string, email: string): Promise<'failed' | 'saved' | 'taken'> {
    const { data: before, error: readError } = await supabase
        .from(USERS_TABLE)
        .select('email')
        .eq('id', userId)
        .maybeSingle()
    if (readError) return 'failed'
    if (!before || before.email === email) return 'saved'
    if (await isEmailTaken(supabase, userId, email)) return 'taken'
    const takenAt = nowISO()
    const { error } = await supabase.from(USERS_TABLE).update({ email, updated_at: takenAt }).eq('id', userId)
    if (error) return 'failed'
    if (!(await isEmailTakenEarlier(supabase, userId, email, takenAt))) return 'saved'
    await supabase
        .from(USERS_TABLE)
        .update({ email: before.email, updated_at: nowISO() })
        .eq('id', userId)
        .eq('email', email)
    return 'taken'
}
