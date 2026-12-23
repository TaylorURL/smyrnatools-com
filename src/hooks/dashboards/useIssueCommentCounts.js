import { useCallback, useRef } from 'react'

import { Database } from '../../services/database/DatabaseService'

/** Counts open issues and comments per asset into `countsRef`. An issue is open until it has a
 *  completion time. */
export function useIssueCommentCounts({
    allEquipmentRef,
    allMixersRef,
    allPickupsRef,
    allTractorsRef,
    allTrailersRef,
    computeStats,
    countsRef: externalCountsRef
}) {
    const internalCountsRef = useRef({ equipment: {}, mixers: {}, pickups: {}, tractors: {}, trailers: {} })
    const countsRef = externalCountsRef || internalCountsRef
    const fetchIssueCommentCounts = useCallback(async () => {
        try {
            const mixerIds = allMixersRef.current.map((m) => m.id).filter(Boolean)
            const tractorIds = allTractorsRef.current.map((t) => t.id).filter(Boolean)
            const trailerIds = allTrailersRef.current.map((t) => t.id).filter(Boolean)
            const equipmentIds = allEquipmentRef.current.map((e) => e.id).filter(Boolean)
            const pickupIds = allPickupsRef.current.map((p) => p.id).filter(Boolean)
            if (![mixerIds, tractorIds, trailerIds, equipmentIds, pickupIds].some((ids) => ids.length)) return
            const [mMaint, mCom, tMaint, tCom, trMaint, trCom, eMaint, eCom, pMaint] = await Promise.all([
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
                    : Promise.resolve({ data: [] }),
                pickupIds.length
                    ? Database.from('pickup_trucks_maintenance').select('*').in('truck_id', pickupIds)
                    : Promise.resolve({ data: [] })
            ])
            const counts = { equipment: {}, mixers: {}, pickups: {}, tractors: {}, trailers: {} }
            const processMaintenanceRecords = (records, assetType, idField) => {
                const recordsList = records || []
                recordsList.forEach((record) => {
                    if (record.time_completed) return
                    const assetId = record[idField]
                    counts[assetType][assetId] = counts[assetType][assetId] || { comments: 0, issues: 0 }
                    counts[assetType][assetId].issues++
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
            processMaintenanceRecords(mMaint.data, 'mixers', 'mixer_id')
            processCommentRecords(mCom.data, 'mixers', 'mixer_id')
            processMaintenanceRecords(tMaint.data, 'tractors', 'tractor_id')
            processCommentRecords(tCom.data, 'tractors', 'tractor_id')
            processMaintenanceRecords(trMaint.data, 'trailers', 'trailer_id')
            processCommentRecords(trCom.data, 'trailers', 'trailer_id')
            processMaintenanceRecords(eMaint.data, 'equipment', 'equipment_id')
            processCommentRecords(eCom.data, 'equipment', 'equipment_id')
            processMaintenanceRecords(pMaint.data, 'pickups', 'truck_id')
            countsRef.current = counts
            computeStats()
        } catch (e) {
            console.error('Failed to fetch issue/comment counts:', e)
        }
    }, [allMixersRef, allTractorsRef, allTrailersRef, allEquipmentRef, allPickupsRef, computeStats, countsRef])
    return { fetchIssueCommentCounts }
}
