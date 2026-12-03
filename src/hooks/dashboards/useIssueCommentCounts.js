import { useCallback, useRef, useState } from 'react'

import { Database } from '../../services/database/DatabaseService'
import GrammarUtility from '../../utils/text/GrammarUtility'

/**
 * Collects open-issue and comment counts for every loaded asset, plus a flat
 * list of issue details the dashboard renders directly.
 *
 * Counts land in `countsRef` rather than state because they are read during
 * stat computation, which the caller drives; only the issue list, which is
 * rendered, is state. A maintenance record counts as an open issue until it
 * carries a completion time, but resolved records still appear in the detail
 * list so the dashboard can show recent activity alongside outstanding work.
 */
export function useIssueCommentCounts({
    allEquipmentRef,
    allMixersRef,
    allTractorsRef,
    allTrailersRef,
    computeStats,
    countsRef: externalCountsRef
}) {
    const internalCountsRef = useRef({ equipment: {}, mixers: {}, tractors: {}, trailers: {} })
    const countsRef = externalCountsRef || internalCountsRef
    const [assetIssueDetails, setAssetIssueDetails] = useState([])
    const fetchIssueCommentCounts = useCallback(async () => {
        try {
            const mixerIds = allMixersRef.current.map((m) => m.id).filter(Boolean)
            const tractorIds = allTractorsRef.current.map((t) => t.id).filter(Boolean)
            const trailerIds = allTrailersRef.current.map((t) => t.id).filter(Boolean)
            const equipmentIds = allEquipmentRef.current.map((e) => e.id).filter(Boolean)
            if (!mixerIds.length && !tractorIds.length && !trailerIds.length && !equipmentIds.length) return
            const [mMaint, mCom, tMaint, tCom, trMaint, trCom, eMaint, eCom] = await Promise.all([
                mixerIds.length
                    ? Database.from('mixers_maintenance').select('*').in('mixer_id', mixerIds)
                    : Promise.resolve({ data: [] }),
                mixerIds.length
                    ? Database.from('mixers_comments')
                          .select('id,mixer_id')
                          .in('mixer_id', mixerIds)
                          .is('resolved_at', null)
                    : Promise.resolve({ data: [] }),
                tractorIds.length
                    ? Database.from('tractors_maintenance').select('*').in('tractor_id', tractorIds)
                    : Promise.resolve({ data: [] }),
                tractorIds.length
                    ? Database.from('tractors_comments')
                          .select('id,tractor_id')
                          .in('tractor_id', tractorIds)
                          .is('resolved_at', null)
                    : Promise.resolve({ data: [] }),
                trailerIds.length
                    ? Database.from('trailers_maintenance').select('*').in('trailer_id', trailerIds)
                    : Promise.resolve({ data: [] }),
                trailerIds.length
                    ? Database.from('trailers_comments')
                          .select('id,trailer_id')
                          .in('trailer_id', trailerIds)
                          .is('resolved_at', null)
                    : Promise.resolve({ data: [] }),
                equipmentIds.length
                    ? Database.from('heavy_equipment_maintenance').select('*').in('equipment_id', equipmentIds)
                    : Promise.resolve({ data: [] }),
                equipmentIds.length
                    ? Database.from('heavy_equipment_comments')
                          .select('id,equipment_id')
                          .in('equipment_id', equipmentIds)
                          .is('resolved_at', null)
                    : Promise.resolve({ data: [] })
            ])
            const counts = { equipment: {}, mixers: {}, tractors: {}, trailers: {} }
            const issueDetails = []
            const mixersMap = new Map(allMixersRef.current.map((a) => [a.id, a]))
            const tractorsMap = new Map(allTractorsRef.current.map((a) => [a.id, a]))
            const trailersMap = new Map(allTrailersRef.current.map((a) => [a.id, a]))
            const equipmentMap = new Map(allEquipmentRef.current.map((a) => [a.id, a]))
            const processMaintenanceRecords = (records, assetMap, assetType, idField, identifierField) => {
                const recordsList = records || []
                recordsList.forEach((record) => {
                    const isResolved = !!record.time_completed
                    const assetId = record[idField]
                    if (!isResolved) {
                        counts[assetType][assetId] = counts[assetType][assetId] || { comments: 0, issues: 0 }
                        counts[assetType][assetId].issues++
                    }
                    const asset = assetMap.get(assetId)
                    const identifier = asset?.[identifierField] || ''
                    const raw = record.description || record.issue || record.details || record.notes || ''
                    const desc = GrammarUtility.cleanDescription(raw || 'Issue')
                    issueDetails.push({
                        assetId,
                        description: desc || 'Issue',
                        identifier,
                        plant: asset?.plantCode || '',
                        resolved: isResolved,
                        type: assetType.charAt(0).toUpperCase() + assetType.slice(1, -1)
                    })
                })
            }
            const processCommentRecords = (records, assetType, idField) => {
                const recordsList = records || []
                recordsList.forEach((record) => {
                    const assetId = record[idField]
                    counts[assetType][assetId] = counts[assetType][assetId] || { comments: 0, issues: 0 }
                    counts[assetType][assetId].comments++
                })
            }
            processMaintenanceRecords(mMaint.data, mixersMap, 'mixers', 'mixer_id', 'truckNumber')
            processCommentRecords(mCom.data, 'mixers', 'mixer_id')
            processMaintenanceRecords(tMaint.data, tractorsMap, 'tractors', 'tractor_id', 'truckNumber')
            processCommentRecords(tCom.data, 'tractors', 'tractor_id')
            processMaintenanceRecords(trMaint.data, trailersMap, 'trailers', 'trailer_id', 'identifyingNumber')
            processCommentRecords(trCom.data, 'trailers', 'trailer_id')
            processMaintenanceRecords(eMaint.data, equipmentMap, 'equipment', 'equipment_id', 'identifyingNumber')
            processCommentRecords(eCom.data, 'equipment', 'equipment_id')
            countsRef.current = counts
            setAssetIssueDetails(issueDetails)
            computeStats()
        } catch (e) {
            console.error('Failed to fetch issue/comment counts:', e)
        }
    }, [allMixersRef, allTractorsRef, allTrailersRef, allEquipmentRef, computeStats, countsRef])
    return { assetIssueDetails, countsRef, fetchIssueCommentCounts }
}
