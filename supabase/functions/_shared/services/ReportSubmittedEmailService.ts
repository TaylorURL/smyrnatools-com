// @ts-ignore
import { DEFAULT_FRONTEND_URL, DEFAULT_LOGO_URL, DM_ROLE_NAME } from '../constants/EmailConstants.ts'
// @ts-ignore
import { buildThemeConfig, envOrDefault } from '../utils/AuthUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../utils/CORSUtility.ts'
// @ts-ignore
import { buildReportSubmittedEmail } from '../utils/ReportSubmittedEmailUtility.js'
// @ts-ignore
import { createAdminClient } from './EmailAdminClientService.ts'
// @ts-ignore
import { sendEmail } from './EmailDeliveryService.ts'

const GM_ROLE_NAME = 'General Manager'

/**
 * Fire-and-forget error report to the centralized error-reporting-service.
 * Used to log failures in notify-report-submitted that would otherwise go unnoticed.
 */
async function reportEmailError(reason: string, context: Record<string, unknown> = {}): Promise<void> {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
    if (!supabaseUrl || !anonKey) return

    const endpoint = `${supabaseUrl}/functions/v1/error-reporting-service/report-batch`
    const contextSummary = Object.entries(context)
        .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
        .join(', ')

    try {
        await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                apikey: anonKey,
                Authorization: `Bearer ${anonKey}`
            },
            body: JSON.stringify({
                errors: [
                    {
                        project: 'smyrnatools.com',
                        error_message: `[email-service] notify-report-submitted failed: ${reason}`,
                        source_file: 'supabase/functions/email-service/index.ts',
                        component_stack: contextSummary || null,
                        url: 'https://smyrnatools.com/internal/email-service'
                    }
                ]
            })
        })
    } catch {
        // Best-effort — never let reporting itself cause a failure.
    }
}

/** Fetches a file from a URL and returns it as a base64-encoded string. */
async function fetchFileAsBase64(url: string): Promise<string | null> {
    try {
        const response = await fetch(url)
        if (!response.ok) return null
        const buffer = await response.arrayBuffer()
        const bytes = new Uint8Array(buffer)
        let binary = ''
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
        return btoa(binary)
    } catch {
        console.error('Failed to fetch file for attachment:', url)
        return null
    }
}

/** POST /email-service/notify-report-submitted { userId, reportTitle, weekLabel, debug? }:
 *  emails the region's General Managers, copying the submitter. Debug sends only to the allowlist. */
export async function handleNotifyReportSubmitted(req: Request, headers: Record<string, string>): Promise<Response> {
    const body = await req.json().catch(() => null)
    if (!body) return errorResponse('Invalid request body', headers, 400)

    const { userId, reportTitle, weekLabel, reportFields, attachmentUrl, debug } = body
    if (!userId || !reportTitle) return errorResponse('userId and reportTitle are required', headers, 400)

    console.log('[notify-report-submitted] START', { userId, reportTitle, hasAttachment: !!attachmentUrl })

    const supabase = createAdminClient()
    const debugMode = debug === true

    try {
        // 1. Get submitter's profile and email
        const [{ data: submitterProfile, error: profileErr }, { data: submitterUser, error: userErr }] =
            await Promise.all([
                supabase
                    .from('users_profiles')
                    .select('first_name, last_name, plant_code')
                    .eq('id', userId)
                    .maybeSingle(),
                supabase.from('users').select('email').eq('id', userId).maybeSingle()
            ])

        console.log('[notify-report-submitted] Step 1 - submitter lookup', {
            plantCode: submitterProfile?.plant_code ?? null,
            hasEmail: Boolean(submitterUser?.email),
            profileErr: profileErr?.message ?? null,
            userErr: userErr?.message ?? null
        })

        if (!submitterProfile?.plant_code || !submitterUser?.email) {
            console.error('[notify-report-submitted] STOP: submitter profile or plant missing')
            await reportEmailError('Submitter profile or plant not found', {
                userId,
                reportTitle,
                profileErr: profileErr?.message,
                userErr: userErr?.message
            })
            return jsonResponse(
                { success: false, sent: false, reason: 'Submitter profile or plant not found' },
                headers
            )
        }

        const submitterName =
            [submitterProfile.first_name, submitterProfile.last_name].filter(Boolean).join(' ') || 'A team member'
        const submitterEmail = submitterUser.email

        // 2. Resolve submitter's plant → region
        const { data: regionLink, error: regionLinkErr } = await supabase
            .from('regions_plants')
            .select('region_id')
            .eq('plant_code', submitterProfile.plant_code)
            .limit(1)
            .maybeSingle()

        console.log('[notify-report-submitted] Step 2 - region link lookup', {
            plantCode: submitterProfile.plant_code,
            regionId: regionLink?.region_id ?? null,
            err: regionLinkErr?.message ?? null
        })

        if (!regionLink?.region_id) {
            console.error('[notify-report-submitted] STOP: plant not linked to any region')
            await reportEmailError("No region found for submitter's plant", {
                userId,
                plantCode: submitterProfile.plant_code,
                regionLinkErr: regionLinkErr?.message
            })
            return jsonResponse(
                { success: false, sent: false, reason: "No region found for submitter's plant" },
                headers
            )
        }

        const { data: region, error: regionErr } = await supabase
            .from('regions')
            .select('region_code, region_name')
            .eq('id', regionLink.region_id)
            .maybeSingle()

        console.log('[notify-report-submitted] Step 2b - region record lookup', {
            regionName: region?.region_name ?? null,
            err: regionErr?.message ?? null
        })

        if (!region) {
            console.error('[notify-report-submitted] STOP: region record not found')
            await reportEmailError('Region record not found', {
                userId,
                regionId: regionLink.region_id,
                regionErr: regionErr?.message
            })
            return jsonResponse({ success: false, sent: false, reason: 'Region not found' }, headers)
        }

        // 3. Get all plant codes in this region
        const { data: regionPlants, error: regionPlantsErr } = await supabase
            .from('regions_plants')
            .select('plant_code')
            .eq('region_id', regionLink.region_id)

        const regionPlantCodes = new Set((regionPlants || []).map((rp) => rp.plant_code))
        console.log('[notify-report-submitted] Step 3 - region plant codes', {
            count: regionPlantCodes.size,
            codes: [...regionPlantCodes],
            err: regionPlantsErr?.message ?? null
        })

        // 4. Find the General Manager role
        const { data: gmRole, error: gmRoleErr } = await supabase
            .from('users_roles')
            .select('id')
            .eq('name', GM_ROLE_NAME)
            .maybeSingle()

        console.log('[notify-report-submitted] Step 4 - GM role lookup', {
            gmRoleId: gmRole?.id ?? null,
            err: gmRoleErr?.message ?? null
        })

        if (!gmRole) {
            console.error('[notify-report-submitted] STOP: General Manager role not found in users_roles')
            await reportEmailError('General Manager role not found in users_roles', {
                userId,
                gmRoleErr: gmRoleErr?.message
            })
            return jsonResponse({ success: false, sent: false, reason: 'General Manager role not found' }, headers)
        }

        // 5. Get all users with the GM role
        const { data: gmPermissions, error: gmPermsErr } = await supabase
            .from('users_permissions')
            .select('user_id')
            .eq('role_id', gmRole.id)

        const gmUserIds = (gmPermissions || []).map((p) => p.user_id)
        console.log('[notify-report-submitted] Step 5 - users with GM role', {
            count: gmUserIds.length,
            userIds: gmUserIds,
            err: gmPermsErr?.message ?? null
        })

        if (gmUserIds.length === 0) {
            console.error('[notify-report-submitted] STOP: no users have GM role')
            await reportEmailError('No users assigned to General Manager role', { userId, gmRoleId: gmRole.id })
            return jsonResponse({ success: false, sent: false, reason: 'No General Managers found' }, headers)
        }

        // 6. Filter GMs to those whose plant is in the submitter's region
        const { data: gmProfiles, error: gmProfilesErr } = await supabase
            .from('users_profiles')
            .select('id, first_name, last_name, plant_code')
            .in('id', gmUserIds)

        console.log('[notify-report-submitted] Step 6 - GM profiles', {
            total: (gmProfiles || []).length,
            profiles: (gmProfiles || []).map((gm) => ({
                id: gm.id,
                plant_code: gm.plant_code,
                inRegion: gm.plant_code ? regionPlantCodes.has(gm.plant_code) : false
            })),
            err: gmProfilesErr?.message ?? null
        })

        const regionGmIds = (gmProfiles || [])
            .filter((gm) => gm.plant_code && regionPlantCodes.has(gm.plant_code))
            .map((gm) => gm.id)

        console.log("[notify-report-submitted] Step 6b - GMs in submitter's region", {
            count: regionGmIds.length,
            ids: regionGmIds
        })

        if (regionGmIds.length === 0) {
            console.error(
                "[notify-report-submitted] STOP: no GMs have a plant_code that matches the submitter's region"
            )
            await reportEmailError("No General Managers have a plant_code in submitter's region", {
                userId,
                submitterPlant: submitterProfile.plant_code,
                regionId: regionLink.region_id,
                regionPlantCodes: [...regionPlantCodes],
                gmProfiles: (gmProfiles || []).map((gm) => ({ id: gm.id, plant_code: gm.plant_code }))
            })
            return jsonResponse(
                { success: false, sent: false, reason: "No General Managers in submitter's region" },
                headers
            )
        }

        // 7. Get GM emails
        const { data: gmUsers, error: gmUsersErr } = await supabase
            .from('users')
            .select('id, email')
            .in('id', regionGmIds)

        const gmEmailMap = new Map((gmUsers || []).map((u) => [u.id, u.email]))
        const toRecipients = (gmProfiles || [])
            .filter((gm) => regionGmIds.includes(gm.id) && gmEmailMap.has(gm.id))
            .map((gm) => ({
                email: gmEmailMap.get(gm.id)!,
                name: [gm.first_name, gm.last_name].filter(Boolean).join(' ') || undefined
            }))

        console.log('[notify-report-submitted] Step 7 - GM emails resolved', {
            toCount: toRecipients.length,
            err: gmUsersErr?.message ?? null
        })

        // 8. District Managers at the submitter's plant: manager_user_ids, kept to that role.
        const { data: dmRoleRow } = await supabase
            .from('users_roles')
            .select('id')
            .eq('name', DM_ROLE_NAME)
            .maybeSingle()

        const { data: dmPlants, error: dmAssignErr } = await supabase
            .from('plants')
            .select('manager_user_ids')
            .eq('plant_code', submitterProfile.plant_code)

        const plantManagerIds: string[] = (dmPlants || []).flatMap(
            (row: { manager_user_ids: string[] | null }) => row.manager_user_ids ?? []
        )

        let dmUserIds: string[] = []
        if (dmRoleRow && plantManagerIds.length > 0) {
            const { data: dmPerms } = await supabase
                .from('users_permissions')
                .select('user_id')
                .eq('role_id', dmRoleRow.id)
                .in('user_id', plantManagerIds)
            dmUserIds = (dmPerms || []).map((perm: { user_id: string }) => perm.user_id)
        }
        console.log('[notify-report-submitted] Step 8 - DM assignments for plant', {
            plant: submitterProfile.plant_code,
            dmUserIds,
            err: dmAssignErr?.message ?? null
        })

        let dmRecipients: Array<{ email: string; name?: string }> = []

        if (dmUserIds.length > 0) {
            const [{ data: dmProfiles, error: dmProfErr }, { data: dmUsers, error: dmUsersErr }] = await Promise.all([
                supabase.from('users_profiles').select('id, first_name, last_name').in('id', dmUserIds),
                supabase.from('users').select('id, email').in('id', dmUserIds)
            ])

            const dmEmailMap = new Map((dmUsers || []).map((u: { id: string; email: string }) => [u.id, u.email]))
            dmRecipients = (dmProfiles || [])
                .filter((dm: { id: string }) => dmEmailMap.has(dm.id))
                .map((dm: { id: string; first_name?: string; last_name?: string }) => ({
                    email: dmEmailMap.get(dm.id)!,
                    name: [dm.first_name, dm.last_name].filter(Boolean).join(' ') || undefined
                }))

            console.log('[notify-report-submitted] Step 8b - DM recipients resolved', {
                dmCount: dmRecipients.length,
                dmProfErr: dmProfErr?.message ?? null,
                dmUsersErr: dmUsersErr?.message ?? null
            })
        } else {
            console.log('[notify-report-submitted] Step 8 - no DMs assigned to this plant, skipping')
        }

        // 10. CC the district manager(s) and the submitter
        const ccRecipients = [...dmRecipients, { email: submitterEmail, name: submitterName }]

        console.log('[notify-report-submitted] Step 10 - final recipient counts', {
            toCount: toRecipients.length,
            ccCount: ccRecipients.length,
            debugMode
        })

        // 11. In debug mode, redirect to the test address and capture real recipients for email annotation
        let finalToList = toRecipients
        let finalCcList = ccRecipients
        let debugInfo: { realTo: string; realCc: string } | undefined

        if (debugMode) {
            const debugEmail = Deno.env.get('EMAIL_DEBUG_WHITELIST')?.split(',')[0]?.trim()
            if (!debugEmail) {
                return jsonResponse({ success: false, sent: false, reason: 'EMAIL_DEBUG_WHITELIST not set' }, headers)
            }
            debugInfo = {
                realTo: toRecipients.map((r) => r.email).join(', '),
                realCc: ccRecipients.map((r) => r.email).join(', ')
            }
            finalToList = [{ email: debugEmail }]
            finalCcList = []
        }

        // Build the email body last, so the debug redirect above has already
        // produced debugInfo for the template to annotate.
        const { subject, html, text } = buildReportSubmittedEmail({
            submitterName,
            reportTitle,
            weekLabel: weekLabel || '',
            plantCode: submitterProfile.plant_code,
            regionName: region.region_name || region.region_code,
            reportFields: Array.isArray(reportFields) ? reportFields : [],
            frontendUrl: envOrDefault('FRONTEND_URL', DEFAULT_FRONTEND_URL),
            theme: buildThemeConfig(),
            logoUrl: envOrDefault('LOGO_URL', DEFAULT_LOGO_URL),
            debugInfo
        })

        // 12. Fetch and base64-encode the PDF attachment if provided
        const emailAttachments: Array<{ content: string; filename: string; disposition: string }> = []
        if (attachmentUrl && typeof attachmentUrl === 'string') {
            console.log('[notify-report-submitted] Step 12 - fetching PDF attachment', { attachmentUrl })
            const base64Content = await fetchFileAsBase64(attachmentUrl)
            if (base64Content) {
                emailAttachments.push({
                    content: base64Content,
                    filename: 'lost-load-writeup.pdf',
                    disposition: 'attachment'
                })
                console.log('[notify-report-submitted] Step 12 - PDF attachment encoded successfully')
            } else {
                console.warn('[notify-report-submitted] Step 12 - PDF fetch returned null, sending without attachment')
            }
        }

        console.log('[notify-report-submitted] Step 13 - calling sendEmail', {
            debugMode,
            finalToCount: finalToList.length
        })
        const result = await sendEmail({
            subject,
            html,
            text,
            toList: finalToList,
            ccList: finalCcList,
            attachments: emailAttachments
        })

        console.log('[notify-report-submitted] DONE', result)
        if (!result.success) {
            await reportEmailError(`sendEmail returned failure: ${result.reason ?? 'unknown'}`, {
                userId,
                toCount: toRecipients.length,
                debugMode
            })
        }
        return jsonResponse(
            {
                ...result,
                debug: debugMode,
                regionName: region.region_name,
                intendedRecipients: toRecipients.length,
                ...(debugMode && {
                    intendedTo: toRecipients.map((r) => r.email),
                    intendedCc: ccRecipients.map((r) => r.email)
                })
            },
            headers
        )
    } catch (err) {
        console.error('[notify-report-submitted] UNHANDLED ERROR:', err)
        await reportEmailError(`Unhandled exception: ${(err as Error)?.message ?? String(err)}`, {
            userId,
            reportTitle
        })
        return errorResponse('Failed to send report notification', headers, 500)
    }
}
