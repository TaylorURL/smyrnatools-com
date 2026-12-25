// @ts-ignore
import { envOrDefault } from '../utils/AuthUtility.ts'
// @ts-ignore
import { buildGuestLoginHtml } from '../utils/GuestLoginEmailUtility.ts'

const GUEST_LOGIN_NOTIFY_DEFAULT = 'trenton@taylorurl.com'
const GUEST_ROLE_NAME = 'Guest'

/* When a Guest-only user signs in, email the admin (`GUEST_LOGIN_NOTIFY_EMAIL` overrides the
 * default). It runs in the background and never blocks sign-in. */
export async function notifyGuestLoginIfApplicable(
    supabase: any,
    args: {
        userId: string
        email: string
        sessionId: string
        profile: { first_name?: string | null; last_name?: string | null; plant_code?: string | null } | null
        browser: string | null
        os: string | null
        device: string | null
    }
): Promise<void> {
    try {
        const { data: roleLinks } = await supabase
            .from('users_permissions')
            .select('users_roles(name)')
            .eq('user_id', args.userId)
        const roleNames = (roleLinks ?? [])
            .map((r: any) => r?.users_roles?.name)
            .filter((n: any) => typeof n === 'string') as string[]
        if (!roleNames.length) return
        const isGuestOnly = roleNames.every((n) => n.toLowerCase() === GUEST_ROLE_NAME.toLowerCase())
        if (!isGuestOnly) return

        const baseUrl = Deno.env.get('SUPABASE_URL') ?? ''
        const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
        const internalToken = Deno.env.get('EDGE_INTERNAL_TOKEN') ?? ''
        const recipient = envOrDefault('GUEST_LOGIN_NOTIFY_EMAIL', GUEST_LOGIN_NOTIFY_DEFAULT)
        if (!baseUrl || !internalToken || !recipient) return

        const html = buildGuestLoginHtml({
            browser: args.browser,
            device: args.device,
            email: args.email,
            firstName: args.profile?.first_name ?? null,
            lastName: args.profile?.last_name ?? null,
            os: args.os,
            plantCode: args.profile?.plant_code ?? null,
            sessionId: args.sessionId,
            when: new Date().toUTCString()
        })

        fetch(`${baseUrl}/functions/v1/email-service/send`, {
            body: JSON.stringify({
                html,
                subject: `Guest sign-in — ${args.email}`,
                to: [{ email: recipient }]
            }),
            headers: {
                Authorization: `Bearer ${anonKey}`,
                'Content-Type': 'application/json',
                'X-Internal-Token': internalToken
            },
            method: 'POST'
        }).catch(() => {})
    } catch {
        /* notification failure must never block sign-in */
    }
}
