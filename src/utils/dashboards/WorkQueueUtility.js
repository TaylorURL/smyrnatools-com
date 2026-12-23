import { DateUtility } from '../dates/DateUtility'
import AssetStatsUtility, { daysSince, displayStatus } from '../statistics/AssetStatisticsUtility'
import VerifiedUtility from '../verifications/VerifiedUtility'

/** The position that drives each kind of truck. */
const DRIVER_POSITION = { Mixer: 'Mixer Operator', Tractor: 'Tractor Operator' }

const plural = (count, word) => `${count.toLocaleString()} ${word}${count === 1 ? '' : 's'}`
const daysAgo = (iso) => {
    const days = daysSince(iso)
    if (days === null) return ''
    return days === 0 ? 'Today' : `${plural(days, 'Day')} Ago`
}
const byPlantThenName = (a, b) =>
    String(a.plantCode || '').localeCompare(String(b.plantCode || ''), undefined, { numeric: true }) ||
    String(a.name).localeCompare(String(b.name), undefined, { numeric: true })
// Rows with no known date go last.
const longestFirst = (a, b) => (b.days ?? -1) - (a.days ?? -1) || byPlantThenName(a, b)

const formatStartDate = (iso) => {
    const [year, month, day] = String(iso).slice(0, 10).split('-').map(Number)
    if (!year || !month || !day) return ''
    return new Date(year, month - 1, day).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })
}

/** The dashboard's work, grouped by the job to be done. Every list holds the plants in scope only,
 *  and a group with nothing in it is still returned, with no rows. */
export function buildWorkQueue({
    equipment,
    mixers,
    operators,
    pendingOperators,
    pickups,
    statusDates,
    tractors,
    trailers,
    trainingOperators
}) {
    const typed = (items, type, nameField) =>
        items.map((asset) => ({ asset, id: asset.id, name: asset[nameField] || 'No Number', type }))
    const trucks = [...typed(mixers, 'Mixer', 'truckNumber'), ...typed(tractors, 'Tractor', 'truckNumber')]
    const everything = [
        ...trucks,
        ...typed(trailers, 'Trailer', 'identifyingNumber'),
        ...typed(equipment, 'Equipment', 'identifyingNumber')
    ]
    // A pickup has no number, so it goes by the person who has it.
    const pickupTrucks = pickups.map((asset) => ({
        asset,
        id: asset.id,
        name: asset.assigned || asset.vin || 'No Number',
        type: 'Pickup'
    }))
    const toRow = ({ asset, id, name, type }, rest) => ({ id, name, plantCode: asset.plantCode, type, ...rest })

    const assignedIds = new Set(
        trucks.filter(({ asset }) => asset.status === 'Active').map(({ asset }) => asset.assignedOperator)
    )
    const freeDrivers = operators.filter(
        (o) =>
            o.status === 'Active' &&
            Object.values(DRIVER_POSITION).includes(o.position) &&
            !assignedIds.has(o.employeeId)
    )
    const freeDriversFor = ({ asset, type }) =>
        freeDrivers.filter((o) => o.plantCode === asset.plantCode && o.position === DRIVER_POSITION[type]).length

    const down = [...everything, ...pickupTrucks]
        .filter(({ asset }) => asset.status === 'In Shop')
        .map((vehicle) => {
            const days = daysSince(statusDates[vehicle.id])
            return toRow(vehicle, {
                days,
                stage: displayStatus(vehicle.asset),
                statusChangedAt: statusDates[vehicle.id],
                when: days === null ? '' : days === 0 ? 'Today' : plural(days, 'Day')
            })
        })
        .sort(longestFirst)
    const withoutDriver = trucks
        .filter(({ asset }) => asset.status === 'Active' && !asset.assignedOperator)
        .map((truck) => {
            const free = freeDriversFor(truck)
            return toRow(truck, { detail: free ? `${plural(free, 'Free Driver')} at This Plant` : 'No Driver' })
        })
        .sort(byPlantThenName)
    const withoutTruck = freeDrivers
        .map((o) => ({ detail: o.position, id: o.employeeId, name: o.name, plantCode: o.plantCode, type: 'Operator' }))
        .sort(byPlantThenName)
    const notVerified = trucks
        .filter(({ asset }) => !VerifiedUtility.isVerified(asset.updatedLast, asset.updatedAt, asset.updatedBy))
        .map((truck) =>
            toRow(truck, {
                days: daysSince(truck.asset.updatedLast),
                detail: truck.asset.updatedLast ? 'Last Verified' : 'Never Verified',
                when: daysAgo(truck.asset.updatedLast)
            })
        )
        .sort(longestFirst)
    const overdue = everything
        .filter(({ asset }) => AssetStatsUtility.isServiceOverdue(asset.lastServiceDate))
        .map((item) =>
            toRow(item, {
                days: daysSince(DateUtility.parseLocalDate(item.asset.lastServiceDate)),
                detail: 'Last Serviced',
                when: daysAgo(DateUtility.parseLocalDate(item.asset.lastServiceDate))
            })
        )
        .sort(longestFirst)
    const person = (o, rest) => ({
        id: o.id,
        name: o.operatorName,
        plantCode: o.operatorPlant,
        type: 'Operator',
        ...rest
    })
    const starting = [
        ...[...pendingOperators]
            .sort((a, b) => String(a.pendingDate || '9').localeCompare(String(b.pendingDate || '9')))
            .map((o) =>
                person(o, {
                    stage: 'Pending Start',
                    when: o.pendingDate ? `Starts ${formatStartDate(o.pendingDate)}` : 'No Start Date'
                })
            ),
        ...trainingOperators
            .map((o) =>
                person(o, { detail: o.trainerName ? `With ${o.trainerName}` : 'No Trainer', stage: 'Training' })
            )
            .sort(byPlantThenName)
    ]

    return [
        { action: 'Open', id: 'down', label: 'Vehicles Down', rows: down, unit: 'Vehicle' },
        { action: 'Assign', id: 'no-driver', label: 'Trucks Without a Driver', rows: withoutDriver, unit: 'Truck' },
        {
            action: 'Open',
            id: 'no-truck',
            label: 'Drivers Without a Truck',
            lists: [{ label: 'Unassigned Operators', status: 'Unassigned Active' }],
            rows: withoutTruck,
            unit: 'Driver'
        },
        { action: 'Verify', id: 'not-verified', label: 'Not Verified This Week', rows: notVerified, unit: 'Truck' },
        { action: 'Open', id: 'overdue', label: 'Service Overdue', rows: overdue, unit: 'Asset' },
        {
            action: 'Open',
            id: 'starting',
            label: 'Starting or In Training',
            lists: [
                { label: 'Pending Start', status: 'Pending Start' },
                { label: 'Training', status: 'Training' }
            ],
            rows: starting,
            unit: 'Person'
        }
    ]
}

/** How many of each plant's trucks are running (status Active) out of all it has, retired ones left
 *  out. */
export function countRunningByPlant(trucks) {
    const counts = {}
    trucks.forEach(({ plantCode, status }) => {
        if (status === 'Retired') return
        const code = String(plantCode || '').trim()
        counts[code] = counts[code] || { running: 0, total: 0 }
        counts[code].total += 1
        if (status === 'Active') counts[code].running += 1
    })
    return counts
}
