import { useCallback, useRef, useState } from 'react'

import { INITIAL_STATS } from '../../constants/dashboards/DashboardConstants'
import { PlantService } from '../../services/plants/PlantService'

/** Holds every asset and operator the dashboard loaded, and counts the fleet and its operators at the
 *  plants in scope. `computeStats` returns a new `stats` object each time, so a view that reads the
 *  refs can recompute from it. */
export function useDashboardStats({ createFilterFn, dashboardRegionCode, updatePlantSet }) {
    const [stats, setStats] = useState(INITIAL_STATS)
    const countsRef = useRef({ equipment: {}, mixers: {}, pickups: {}, tractors: {}, trailers: {} })
    const allMixersRef = useRef([])
    const allTractorsRef = useRef([])
    const allTrailersRef = useRef([])
    const allEquipmentRef = useRef([])
    const allPickupsRef = useRef([])
    const allOperatorsRef = useRef([])
    const computeStats = useCallback(() => {
        const region = PlantService.getRegionByCode(dashboardRegionCode)
        const consider = createFilterFn(updatePlantSet(region?.type))
        const inScope = (asset) => asset.status !== 'Retired' && consider(asset.plantCode)
        // Aggregate regions run no mixer fleet, so mixers are left out of their counts.
        const mixers = region?.type === 'Aggregate' ? [] : allMixersRef.current.filter(inScope)
        const tractors = allTractorsRef.current.filter(inScope)
        const mixerAssignedIds = new Set(mixers.map((mixer) => mixer.assignedOperator))
        const tractorAssignedIds = new Set(tractors.map((tractor) => tractor.assignedOperator))
        const operators = { ...INITIAL_STATS.operators }
        allOperatorsRef.current.forEach((o) => {
            if (!consider(o.plantCode)) return
            operators.total++
            if (o.status === 'Active') {
                operators.active++
                if (mixerAssignedIds.has(o.employeeId)) {
                    operators.assigned++
                    operators.mixerAssigned++
                } else if (tractorAssignedIds.has(o.employeeId)) {
                    operators.assigned++
                    operators.tractorAssigned++
                } else {
                    operators.unassigned++
                }
            } else if (o.status === 'Pending Start') {
                operators.pending++
            } else if (o.status === 'Light Duty') {
                operators.lightDuty++
            } else if (o.status === 'Training') {
                operators.training++
            }
        })
        const others = [allTrailersRef, allEquipmentRef, allPickupsRef].map((ref) => ref.current.filter(inScope).length)
        setStats({
            fleetTotal: others.reduce((sum, count) => sum + count, mixers.length + tractors.length),
            operators
        })
    }, [dashboardRegionCode, updatePlantSet, createFilterFn])
    return {
        allEquipmentRef,
        allMixersRef,
        allOperatorsRef,
        allPickupsRef,
        allTractorsRef,
        allTrailersRef,
        computeStats,
        countsRef,
        stats
    }
}
