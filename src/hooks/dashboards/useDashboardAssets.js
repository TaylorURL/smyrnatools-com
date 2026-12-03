import { useEffect, useRef, useState } from 'react'

import { DASHBOARD_CACHE_KEY, DASHBOARD_CACHE_TTL_MS } from '../../constants/dashboards/DashboardConstants'
import { EquipmentService } from '../../services/equipment/EquipmentService'
import { MixerService } from '../../services/mixers/MixerService'
import { OperatorService } from '../../services/operators/OperatorService'
import { PickupTruckService } from '../../services/pickup-trucks/PickupTruckService'
import { TractorService } from '../../services/tractors/TractorService'
import { TrailerService } from '../../services/trailers/TrailerService'
import DashboardUtility from '../../utils/dashboards/DashboardUtility'

/**
 * Loads every fleet asset the dashboard summarizes — mixers, tractors,
 * trailers, equipment, pickups, and operators — into the caller's refs.
 *
 * Each list is slimmed to the handful of fields the dashboard actually reads
 * before it is stored, which is what makes the whole fleet small enough to
 * hold in sessionStorage. A cache entry newer than the TTL is applied and
 * rendered right away while the network fetch runs behind it, so a returning
 * user sees the dashboard without waiting on six requests.
 *
 * Individual services fail independently: a service that errors contributes an
 * empty list rather than blanking the dashboard.
 */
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
            try {
                const [mix, trac, trail, equip, pick, ops] = await Promise.all([
                    MixerService.getAllMixers().catch(() => []),
                    TractorService.getAllTractors().catch(() => []),
                    TrailerService.fetchTrailers().catch(() => []),
                    EquipmentService.getAllEquipments().catch(() => []),
                    PickupTruckService.getAll().catch(() => []),
                    OperatorService.getAllOperators().catch(() => [])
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
                    // `dataReady` gates the skeleton and the follow-on fetches
                    // that read these refs, so it trails `loading` by a beat
                    // rather than flipping in the same commit the refs are
                    // filled in.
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
