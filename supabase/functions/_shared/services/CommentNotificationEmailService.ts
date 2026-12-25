// @ts-ignore
import { DEFAULT_FRONTEND_URL, DEFAULT_LOGO_URL, DM_ROLE_NAME } from '../constants/EmailConstants.ts'
// @ts-ignore
import { buildThemeConfig, envOrDefault } from '../utils/AuthUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { buildCommentNotificationEmail } from '../utils/CommentNotificationEmailUtility.js'
// @ts-ignore
import { createAdminClient } from './EmailAdminClientService.ts'
// @ts-ignore
import { sendEmail } from './EmailDeliveryService.ts'

const PM_ROLE_NAME = 'Plant Manager'
const PM_EQUIP_ROLE_NAME = 'Plant Manager & Equipment Manager'

/** POST /email-service/notify-comment-added: emails only the plant's Plant and District
 *  Managers, skipping the commenter and anyone with accept_comment_emails off. */
export async function handleNotifyCommentAdded(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await req.json().catch(() => null)
    if (!body) return errorResponse('Invalid request body', headers, 400)

    const { commenterId, commenterName, commentText, assetType, assetNumber, plantCode, debug } = body
    if (!commenterId || !plantCode || !commentText) {
        return jsonResponse({ success: false, sent: false, reason: 'Missing required fields' }, headers)
    }

    const supabase = createAdminClient()
    const debugMode = debug === true

    try {
        // 1. Find Plant Manager role IDs
        const { data: pmRoles } = await supabase
            .from('users_roles')
            .select('id')
            .in('name', [PM_ROLE_NAME, PM_EQUIP_ROLE_NAME])

        const pmRoleIds = (pmRoles || []).map((r: { id: string }) => r.id)

        // 2. Find District Manager role ID
        const { data: dmRole } = await supabase.from('users_roles').select('id').eq('name', DM_ROLE_NAME).maybeSingle()

        // 3. Get Plant Managers for this plant
        let pmRecipients: Array<{ email: string; name?: string }> = []
        if (pmRoleIds.length > 0) {
            // Get users with PM roles
            const { data: pmPerms } = await supabase
                .from('users_permissions')
                .select('user_id')
                .in('role_id', pmRoleIds)
            const pmUserIds = (pmPerms || []).map((p: { user_id: string }) => p.user_id)

            if (pmUserIds.length > 0) {
                // Filter to those assigned to this plant (primary or additional)
                const { data: pmProfiles } = await supabase
                    .from('users_profiles')
                    .select('id, first_name, last_name, plant_code, additional_assigned_plants')
                    .in('id', pmUserIds)

                const matchingPmIds = (pmProfiles || [])
                    .filter((p: any) => {
                        if (p.id === commenterId) return false
                        if (p.plant_code === plantCode) return true
                        const additional = Array.isArray(p.additional_assigned_plants)
                            ? p.additional_assigned_plants
                            : []
                        return additional.includes(plantCode)
                    })
                    .map((p: any) => p.id)

                if (matchingPmIds.length > 0) {
                    // Check preferences — exclude those who opted out
                    const { data: prefs } = await supabase
                        .from('users_preferences')
                        .select('user_id, accept_comment_emails')
                        .in('user_id', matchingPmIds)
                    const optedOut = new Set(
                        (prefs || []).filter((p: any) => p.accept_comment_emails === false).map((p: any) => p.user_id)
                    )
                    const eligiblePmIds = matchingPmIds.filter((id: string) => !optedOut.has(id))

                    if (eligiblePmIds.length > 0) {
                        const [{ data: profiles }, { data: users }] = await Promise.all([
                            supabase.from('users_profiles').select('id, first_name, last_name').in('id', eligiblePmIds),
                            supabase.from('users').select('id, email').in('id', eligiblePmIds)
                        ])
                        const emailMap = new Map((users || []).map((u: any) => [u.id, u.email]))
                        pmRecipients = (profiles || [])
                            .filter((p: any) => emailMap.has(p.id))
                            .map((p: any) => ({
                                email: emailMap.get(p.id)!,
                                name: [p.first_name, p.last_name].filter(Boolean).join(' ') || undefined
                            }))
                    }
                }
            }
        }

        // 4. Get District Managers for this plant
        let dmRecipients: Array<{ email: string; name?: string }> = []
        if (dmRole) {
            const { data: dmPlants } = await supabase
                .from('plants')
                .select('manager_user_ids')
                .eq('plant_code', plantCode)

            const dmUserIds = (dmPlants || [])
                .flatMap((row: any) => row.manager_user_ids ?? [])
                .filter((id: string) => id !== commenterId)

            if (dmUserIds.length > 0) {
                // Verify DM role
                const { data: dmPerms } = await supabase
                    .from('users_permissions')
                    .select('user_id')
                    .eq('role_id', dmRole.id)
                    .in('user_id', dmUserIds)
                const verifiedDmIds = (dmPerms || []).map((p: any) => p.user_id)

                if (verifiedDmIds.length > 0) {
                    const { data: prefs } = await supabase
                        .from('users_preferences')
                        .select('user_id, accept_comment_emails')
                        .in('user_id', verifiedDmIds)
                    const optedOut = new Set(
                        (prefs || []).filter((p: any) => p.accept_comment_emails === false).map((p: any) => p.user_id)
                    )
                    const eligibleDmIds = verifiedDmIds.filter((id: string) => !optedOut.has(id))

                    if (eligibleDmIds.length > 0) {
                        const [{ data: profiles }, { data: users }] = await Promise.all([
                            supabase.from('users_profiles').select('id, first_name, last_name').in('id', eligibleDmIds),
                            supabase.from('users').select('id, email').in('id', eligibleDmIds)
                        ])
                        const emailMap = new Map((users || []).map((u: any) => [u.id, u.email]))
                        dmRecipients = (profiles || [])
                            .filter((p: any) => emailMap.has(p.id))
                            .map((p: any) => ({
                                email: emailMap.get(p.id)!,
                                name: [p.first_name, p.last_name].filter(Boolean).join(' ') || undefined
                            }))
                    }
                }
            }
        }

        // 5. Combine and deduplicate
        const allRecipients = [...pmRecipients, ...dmRecipients]
        const seen = new Set<string>()
        const uniqueRecipients = allRecipients.filter((r) => {
            const key = r.email.toLowerCase()
            if (seen.has(key)) return false
            seen.add(key)
            return true
        })

        if (uniqueRecipients.length === 0) {
            return jsonResponse({ success: true, sent: false, reason: 'No eligible recipients' }, headers)
        }

        // 6. Build and send email
        const { subject, html, text } = buildCommentNotificationEmail({
            commenterName: commenterName || 'A team member',
            commentText,
            assetType: assetType || 'Asset',
            assetNumber: assetNumber || '',
            plantCode,
            frontendUrl: envOrDefault('FRONTEND_URL', DEFAULT_FRONTEND_URL),
            theme: buildThemeConfig(),
            logoUrl: envOrDefault('LOGO_URL', DEFAULT_LOGO_URL)
        })

        console.log('[email-service] Sending comment-added notifications', {
            recipientCount: uniqueRecipients.length
        })

        const result = await sendEmail({
            subject,
            html,
            text,
            toList: uniqueRecipients,
            debugMode
        })

        return jsonResponse({ ...result, debug: debugMode, recipientCount: uniqueRecipients.length }, headers)
    } catch (err) {
        console.error('notify-comment-added failed:', err)
        return errorResponse('Failed to send comment notification', headers, 500)
    }
}
