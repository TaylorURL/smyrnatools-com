import { useMemo } from 'react'

import {
    aujsState,
    compareTrucks,
    delayedByPlant,
    elapsedMs,
    idleFlash,
    isInternalTransit,
    isOnYardClock,
    isSameDispatchDay,
    isShutDownForDay,
    lastTickets,
    lateLoadsByPlant,
    loadingRate,
    queueLoading,
    rotationStage,
    timerState,
    yardsByPlant
} from '../../utils/dispatch/DispatchTimerUtility'
import useDispatchYard from './useDispatchYard'

const EMPTY_YARD = { clocks: [], parked: [] }

function byPlantCode(a, b) {
    return String(a.plant_code).localeCompare(String(b.plant_code), undefined, { numeric: true })
}

/** Everything the Dispatch board knows about each plant, one row a plant, so the Live tab, the Drone View and the
 *  Dashboard all read the same numbers. */
export default function useDispatchBoard(regionCode) {
    const { feed, isLoading, mixerInfo, now, plants, trucks } = useDispatchYard(regionCode)

    const today = useMemo(() => trucks.filter((t) => isSameDispatchDay(t.updated_at, now)), [trucks, now])

    // Only an active truck running on its clock is waiting in the yard; any other truck in a yard is
    // parked, and shows only with Parked Trucks on.
    const yardByPlant = useMemo(() => {
        const groups = new Map()
        const group = (code) => {
            if (!groups.has(code)) groups.set(code, { clocks: [], parked: [] })
            return groups.get(code)
        }
        for (const truck of today) {
            if (!truck.in_yard) continue
            const g = group(truck.plant_code)
            if (isOnYardClock(truck, now)) g.clocks.push(truck)
            else g.parked.push(truck)
        }
        for (const g of groups.values()) {
            g.clocks.sort((a, b) => compareTrucks(a, b, now))
            g.parked.sort((a, b) => String(a.truck_name).localeCompare(String(b.truck_name)))
        }
        return groups
    }, [today, now])

    const rotationByPlant = useMemo(() => {
        const groups = new Map()
        const tickets = lastTickets(feed, now)
        for (const truck of trucks) {
            const inTransit = isInternalTransit(truck, now)
            const stage = rotationStage(truck, tickets, now)
            if (!stage && !inTransit) continue
            const plant = truck.in_yard
                ? truck.plant_code
                : truck.last_plant_code || mixerInfo.get(truck.mixer_id)?.assignedPlant
            const code = String(plant || '').toUpperCase()
            if (!code) continue
            if (!groups.has(code)) groups.set(code, { over: 0, transitTrucks: [], trucks: [] })
            const g = groups.get(code)
            if (inTransit) {
                g.transitTrucks.push(truck)
                continue
            }
            const onClock = truck.in_yard && isOnYardClock(truck, now)
            if (onClock && timerState(elapsedMs(truck.timer_started_at, now)) === 'over') g.over += 1
            g.trucks.push({ stage, truck })
        }
        for (const g of groups.values()) {
            g.trucks = queueLoading(g.trucks, tickets)
            for (const { stage } of g.trucks) g[stage] = (g[stage] || 0) + 1
        }
        return groups
    }, [trucks, feed, now, mixerInfo])

    const sitesByPlant = useMemo(() => delayedByPlant(today, feed, now), [today, feed, now])

    const lateByPlant = useMemo(() => lateLoadsByPlant(feed, now), [feed, now])
    const yards = useMemo(() => yardsByPlant(feed, now), [feed, now])
    const aujs = aujsState(feed, now)

    const orderedPlants = useMemo(() => plants.filter((p) => p.plant_code !== 'HQ').sort(byPlantCode), [plants])

    const rows = useMemo(
        () =>
            orderedPlants.map((plant) => {
                const code = plant.plant_code
                const upper = String(code).toUpperCase()
                const rotation = rotationByPlant.get(upper)
                const late = lateByPlant.get(code) || []
                return {
                    code,
                    flash: idleFlash(rotation?.trucks || [], late.length > 0, now),
                    late,
                    ordered: yards?.[code],
                    plant,
                    rate: loadingRate(feed, code, now),
                    rotation,
                    shutDown: isShutDownForDay(feed, code, !!rotation?.trucks.length, now),
                    sites: sitesByPlant.get(upper) || [],
                    yard: yardByPlant.get(code) || EMPTY_YARD
                }
            }),
        [orderedPlants, rotationByPlant, lateByPlant, sitesByPlant, yardByPlant, yards, feed, now]
    )

    return { aujsLive: aujs === 'live', feed, isLoading, mixerInfo, now, orderedPlants, rows, trucks, yards }
}
