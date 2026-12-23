import { useEffect, useState } from 'react'

import { INITIAL_PLANT_NOTIFICATIONS } from '../../constants/dashboards/DashboardConstants'

const filterByPlantSet = (operators, plantSet) =>
    operators.filter(
        (o) =>
            plantSet.size === 0 ||
            plantSet.has(String(o.operatorPlant || '').trim()) ||
            plantSet.has(String(o.trainerPlant || '').trim())
    )
/** Alerts for the plants in scope that no single plant owns: operators with no truck, about to start
 *  or in training, and more mixers in the shop than spares to cover them. */
export function usePlantNotifications({
    allMixersRef,
    allOperatorsFullRef,
    allTractorsRef,
    createFilterFn,
    dataReady,
    pendingStartOperators,
    plantSetRef,
    trainingOperators
}) {
    const [plantNotifications, setPlantNotifications] = useState(INITIAL_PLANT_NOTIFICATIONS)
    useEffect(() => {
        if (!dataReady) return
        const plantSet = plantSetRef.current
        const consider = createFilterFn(plantSet)
        const mixers = allMixersRef.current.filter((m) => consider(m.plantCode))
        const spareCount = mixers.filter((m) => m.status === 'Spare').length
        const inShopCount = mixers.filter((m) => m.status === 'In Shop').length
        const tractors = allTractorsRef.current.filter((t) => consider(t.plantCode))
        const assignedOperatorIds = new Set(
            [...mixers, ...tractors].filter((asset) => asset.status === 'Active').map((asset) => asset.assignedOperator)
        )
        setPlantNotifications({
            pendingOperators: filterByPlantSet(pendingStartOperators, plantSet),
            shopIssue: spareCount < inShopCount ? { inShopCount, spareCount } : null,
            trainingOperators: filterByPlantSet(trainingOperators, plantSet),
            unassignedOperators: allOperatorsFullRef.current.filter(
                (o) => o.status === 'Active' && consider(o.plantCode) && !assignedOperatorIds.has(o.employeeId)
            )
        })
    }, [
        dataReady,
        pendingStartOperators,
        trainingOperators,
        plantSetRef,
        createFilterFn,
        allMixersRef,
        allTractorsRef,
        allOperatorsFullRef
    ])
    return { plantNotifications }
}
