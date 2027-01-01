import { useEffect, useRef, useState } from 'react'

import { DASHBOARD_CACHE_KEY, DASHBOARD_CACHE_TTL_MS } from '../../constants/dashboards/DashboardConstants'
import { EquipmentService } from '../../services/equipment/EquipmentService'
import { MixerService } from '../../services/mixers/MixerService'
import { OperatorService } from '../../services/operators/OperatorService'
import { PickupTruckService } from '../../services/pickup-trucks/PickupTruckService'
import { TractorService } from '../../services/tractors/TractorService'
import { TrailerService } from '../../services/trailers/TrailerService'
import DashboardUtility from '../../utils/dashboards/DashboardUtility'

/** Loads all fleet assets for the dashboard, trimmed to the fields it uses and cached in
 *  sessionStorage. A fresh cache shows at once while reloading; a failing service gives an empty list. */
export function useDashboardAssets({
    allEquipmentRef,
    allMixersRef,
    allOperatorsRef,
    allPickupsRef,
    allTractorsRef,
    allTrailersRef,
    computeStats,
    refreshKey
}) {
    const [loading, setLoading] = useState(true)
    const [dataReady, setDataReady] = useState(false)
    const [error, setError] = useState('')
    const [trainingOperators, setTrainingOperators] = useState([])
    const [pendingStartOperators, setPendingStartOperators] = useState([])
    const allOperatorsFullRef = useRef([])
    const initialLoadRef = useRef(true)
    useEffect(() => {
        let cancelled = false
        let readyTimerId
        async function fetchAssets() {
            setError('')
            const now = Date.now()
            if (initialLoadRef.current) {
                try {
                    const raw = sessionStorage.getItem(DASHBOARD_CACHE_KEY)
                    if (raw) {
                        const parsed = JSON.parse(raw)
                        if (parsed && now - (parsed.savedAt || 0) < DASHBOARD_CACHE_TTL_MS) {
                            allMixersRef.current = (parsed.mixers || []).map(DashboardUtility.slimMixer)
                            allTractorsRef.current = (parsed.tractors || []).map(DashboardUtility.slimTractor)
                            allTrailersRef.current = (parsed.trailers || []).map(DashboardUtility.slimTrailer)
                            allEquipmentRef.current = (parsed.equipment || []).map(DashboardUtility.slimEquipment)
                            allPickupsRef.current = (parsed.pickups || []).map(DashboardUtility.slimPickup)
                            allOperatorsRef.current = (parsed.operators || []).map(DashboardUtility.slimOperator)
                            computeStats()
                            setDataReady(true)
                            setLoading(false)
                        }
                    }
                } catch (e) {
                    console.error('Failed to read dashboard cache from sessionStorage:', e)
                }
            }
            let hasFailedLoad = false
            const emptyOnFailure = () => {
                hasFailedLoad = true
                return []
            }
            try {
                const [mix, trac, trail, equip, pick, ops] = await Promise.all([
                    MixerService.getAllMixers().catch(emptyOnFailure),
                    TractorService.getAllTractors().catch(emptyOnFailure),
                    TrailerService.fetchTrailers().catch(emptyOnFailure),
                    EquipmentService.getAllEquipments().catch(emptyOnFailure),
                    PickupTruckService.getAll().catch(emptyOnFailure),
                    OperatorService.getAllOperators().catch(emptyOnFailure)
                ])
                if (cancelled) return
                allMixersRef.current = mix.map(DashboardUtility.slimMixer)
                allTractorsRef.current = trac.map(DashboardUtility.slimTractor)
                allTrailersRef.current = trail.map(DashboardUtility.slimTrailer)
                allEquipmentRef.current = equip.map(DashboardUtility.slimEquipment)
                allPickupsRef.current = pick.map(DashboardUtility.slimPickup)
                allOperatorsFullRef.current = ops
                allOperatorsRef.current = ops.map(DashboardUtility.slimOperator)
                const operatorsById = new Map(ops.map((o) => [o.employeeId, o]))
                const training = ops
                    .filter((o) => o.status === 'Training')
                    .map((o) => {
                        const trainer = o.assignedTrainer ? operatorsById.get(o.assignedTrainer) : null
                        return {
                            id: o.employeeId,
                            operatorName: o.name || '',
                            operatorPlant: o.plantCode || '',
                            operatorPosition: o.position || '',
                            trainerName: trainer?.name || '',
                            trainerPlant: trainer?.plantCode || ''
                        }
                    })
                setTrainingOperators(training)
                const pending = ops
                    .filter((o) => o.status === 'Pending Start')
                    .map((o) => {
                        const trainer = o.assignedTrainer ? operatorsById.get(o.assignedTrainer) : null
                        return {
                            id: o.employeeId,
                            operatorName: o.name || '',
                            operatorPlant: o.plantCode || '',
                            pendingDate: o.pendingStartDate || '',
                            trainerPlant: trainer?.plantCode || ''
                        }
                    })
                setPendingStartOperators(pending)
                computeStats()
                // A failed load's empty list must not be shown again from the cache.
                if (hasFailedLoad) return
                try {
                    sessionStorage.setItem(
                        DASHBOARD_CACHE_KEY,
                        JSON.stringify({
                            equipment: allEquipmentRef.current,
                            mixers: allMixersRef.current,
                            operators: allOperatorsRef.current,
                            pickups: allPickupsRef.current,
                            savedAt: Date.now(),
                            tractors: allTractorsRef.current,
                            trailers: allTrailersRef.current
                        })
                    )
                } catch (e) {
                    console.error('Failed to write dashboard cache to sessionStorage:', e)
                }
            } catch (err) {
                console.error('Dashboard data fetch error:', err)
                if (!cancelled) setError('Failed to load dashboard data')
            } finally {
                if (!cancelled) {
                    // `dataReady` turns on a moment after `loading` turns off, once the refs are filled.
                    setLoading(false)
                    readyTimerId = setTimeout(() => setDataReady(true), 300)
                }
            }
        }
        fetchAssets()
        return () => {
            cancelled = true
            clearTimeout(readyTimerId)
        }
    }, [
        refreshKey,
        computeStats,
        allEquipmentRef,
        allMixersRef,
        allOperatorsRef,
        allPickupsRef,
        allTractorsRef,
        allTrailersRef
    ])
    return {
        allOperatorsFullRef,
        dataReady,
        error,
        loading,
        pendingStartOperators,
        trainingOperators
    }
}
