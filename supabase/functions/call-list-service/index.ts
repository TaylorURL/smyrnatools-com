// @ts-ignore
import {
    bulkAssignSalesReps,
    geocodeAccounts,
    loadAccount,
    saveAccount
} from '../_shared/services/call-list/CallListAccountService.ts'
// @ts-ignore
import { deleteContact, listContacts, saveContact } from '../_shared/services/call-list/CallListContactService.ts'
// @ts-ignore
import { loadLeaderboard, loadMyDesk, loadRoster } from '../_shared/services/call-list/CallListDeskService.ts'
// @ts-ignore
import {
    completeFollowup,
    deleteFollowup,
    listFollowups,
    saveFollowup
} from '../_shared/services/call-list/CallListFollowupService.ts'
// @ts-ignore
import {
    deleteLog,
    listInteractions,
    listRecentActivity,
    logCall,
    logInteraction
} from '../_shared/services/call-list/CallListInteractionService.ts'
// @ts-ignore
import {
    deleteOpportunity,
    listOpportunities,
    moveOpportunityStage,
    saveOpportunity
} from '../_shared/services/call-list/CallListOpportunityService.ts'
// @ts-ignore
import { deletePin, listPins, savePin } from '../_shared/services/call-list/CallListPinService.ts'
// @ts-ignore
import { errorResponse, getCorsHeaders, handleOptions } from '../_shared/utils/CORSUtility.ts'

Deno.serve(async (req) => {
    const origin = req.headers.get('origin')
    if (req.method === 'OPTIONS') return handleOptions(origin)
    const headers = getCorsHeaders(origin)
    try {
        const url = new URL(req.url)
        const endpoint = url.pathname.split('/').pop()

        // Awaited, so a rejection is answered by the catch below.
        switch (endpoint) {
            case 'roster':
                return await loadRoster(req, headers)
            case 'account':
                return await loadAccount(req, headers)
            case 'save-account':
                return await saveAccount(req, headers)
            case 'log-interaction':
                return await logInteraction(req, headers)
            case 'contacts':
                return await listContacts(req, headers)
            case 'save-contact':
                return await saveContact(req, headers)
            case 'delete-contact':
                return await deleteContact(req, headers)
            case 'history':
            case 'interactions':
                return await listInteractions(req, headers)
            case 'leaderboard':
                return await loadLeaderboard(req, headers)
            case 'recent-activity':
                return await listRecentActivity(req, headers)
            case 'log-call':
                return await logCall(req, headers)
            case 'delete-log':
                return await deleteLog(req, headers)
            case 'bulk-assign-sales-reps':
                return await bulkAssignSalesReps(req, headers)
            case 'followups-list':
                return await listFollowups(req, headers)
            case 'save-followup':
                return await saveFollowup(req, headers)
            case 'complete-followup':
                return await completeFollowup(req, headers)
            case 'delete-followup':
                return await deleteFollowup(req, headers)
            case 'my-desk':
                return await loadMyDesk(req, headers)
            case 'opportunities-list':
                return await listOpportunities(req, headers)
            case 'save-opportunity':
                return await saveOpportunity(req, headers)
            case 'move-stage':
                return await moveOpportunityStage(req, headers)
            case 'delete-opportunity':
                return await deleteOpportunity(req, headers)
            case 'geocode-accounts':
                return await geocodeAccounts(req, headers)
            case 'save-pin':
                return await savePin(req, headers)
            case 'pins-list':
                return await listPins(req, headers)
            case 'delete-pin':
                return await deletePin(req, headers)
            default:
                return errorResponse('Invalid endpoint', headers, 404, { path: url.pathname })
        }
    } catch {
        return errorResponse('Internal server error', headers, 500)
    }
})
