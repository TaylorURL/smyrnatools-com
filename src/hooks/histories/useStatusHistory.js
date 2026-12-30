import { useCallback, useEffect, useRef, useState } from 'react'

import { Database } from '../../services/database/DatabaseService'
import { PlantService } from '../../services/plants/PlantService'

const HISTORY_TABLES = [
    { key: 'mixers', table: 'mixers_history' },
    { key: 'tractors', table: 'tractors_history' }
]
const EMPTY_HISTORY = { mixers: [], tractors: [] }

/** Loads every status change for mixers and tractors, which the alerts use to find long shop
 *  stays. Also keeps the shared plant set in step with the chosen plant. */
export function useStatusHistory({
    allMixersRef,
    dashboardRegionCode,
    dataReady,
    loading,
    refreshKey,
    updatePlantSet
}) {
    const [historyLoaded, setHistoryLoaded] = useState(false)
    const historyRecordsRef = useRef(EMPTY_HISTORY)
    const syncPlantSet = useCallback(() => {
        updatePlantSet(PlantService.getRegionByCode(dashboardRegionCode)?.type)
    }, [dashboardRegionCode, updatePlantSet])
    const fetchStatusHistory = useCallback(async () => {
        try {
            const results = await Promise.all(
                HISTORY_TABLES.map(({ table }) =>
                    Database.from(table).select('*').eq('field_name', 'status').order('changed_at', { ascending: true })
                )
            )
            historyRecordsRef.current = Object.fromEntries(
                HISTORY_TABLES.map(({ key }, i) => [key, results[i].data || []])
            )
            syncPlantSet()
            setHistoryLoaded(true)
        } catch (e) {
            console.error('Failed to fetch status history:', e)
        }
    }, [syncPlantSet])
    useEffect(() => {
        if (!loading && dataReady && allMixersRef.current.length > 0) fetchStatusHistory()
    }, [loading, dataReady, refreshKey, fetchStatusHistory, allMixersRef])
    useEffect(() => {
        if (historyLoaded) syncPlantSet()
    }, [historyLoaded, syncPlantSet])
    return { historyLoaded, historyRecordsRef }
}
