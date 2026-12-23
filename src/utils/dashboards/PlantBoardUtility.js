import { MIXER_SHOP_STATUS_OPTIONS } from '../../constants/mixers/MixerDetailConstants'
import AssetStatsUtility from '../statistics/AssetStatisticsUtility'
import VerifiedUtility from '../verifications/VerifiedUtility'

const MS_PER_DAY = 86400000
const GONE = ['Retired', 'Sold']

/** The fleets the board can show. `position` is the job that drives one, so only those are matched
 *  with drivers and checked each week. `noService` ones have no service dates. */
export const BOARD_FLEETS = [
    {
        isTruck: true,
        key: 'mixers',
        label: 'Mixers',
        numberOf: (a) => a.truckNumber,
        one: 'Mixer',
        position: 'Mixer Operator'
    },
    {
        isTruck: true,
        key: 'tractors',
        label: 'Tractors',
        numberOf: (a) => a.truckNumber,
        one: 'Tractor',
        position: 'Tractor Operator'
    },
    { key: 'trailers', label: 'Trailers', numberOf: (a) => a.identifyingNumber, one: 'Trailer' },
    { key: 'equipment', label: 'Equipment', numberOf: (a) => a.identifyingNumber, one: 'Equipment' },
    {
        isTruck: true,
        key: 'pickups',
        label: 'Pickup Trucks',
        noService: true,
        numberOf: (a) => a.assigned || (a.vin && `VIN ${a.vin.slice(-6)}`),
        one: 'Pickup Truck'
    }
]

/** Every list on a plant's row. Each holds the assets themselves, so a count can open into them. */
const createTally = () => ({
    activeDrivers: 0,
    activeTrucks: 0,
    issueCount: 0,
    issues: [],
    noDriver: [],
    overdue: [],
    running: 0,
    shop: [],
    spare: 0,
    stationary: 0,
    total: 0,
    unverified: []
})

const codeOf = (plant) => String(plant.plantCode || plant.plant_code || '').trim()

function tallyAsset(tally, asset, fleet, issues) {
    const entry = {
        fleet: fleet.key,
        id: asset.id,
        isTruck: fleet.isTruck,
        issues,
        label: `${fleet.one} ${fleet.numberOf(asset) || 'Not Assigned'}`,
        number: fleet.numberOf(asset) || 'Not Assigned',
        since: asset.statusChangedAt,
        stage: MIXER_SHOP_STATUS_OPTIONS.find(
            ({ value }) =>
                fleet.key === 'mixers' &&
                value === (asset.shopStatus || (asset.downInYard ? 'down_in_yard' : 'in_shop'))
        )?.label
    }
    tally.total++
    if (asset.status === 'Active') tally.running++
    else if (asset.status === 'Spare') tally.spare++
    else if (asset.status === 'Stationary') tally.stationary++
    else if (asset.status === 'In Shop') tally.shop.push(entry)
    if (AssetStatsUtility.isServiceOverdue(asset.lastServiceDate)) tally.overdue.push(entry)
    if (issues > 0) {
        tally.issueCount += issues
        tally.issues.push(entry)
    }
    if (!fleet.position) return
    if (asset.status === 'Active') {
        tally.activeTrucks++
        if (!asset.assignedOperator) tally.noDriver.push(entry)
    }
    if (!VerifiedUtility.isVerified(asset.updatedLast, asset.updatedAt, asset.updatedBy)) tally.unverified.push(entry)
}

/** One entry per plant in scope, with a tally for each fleet. Retired and sold assets are left out, and so are
 *  mixers when `isAggregate`, since aggregate regions run none. */
export function tallyPlants({ assets, consider, counts, isAggregate, operators, plants }) {
    const fleets = BOARD_FLEETS.filter(({ key }) => !(isAggregate && key === 'mixers'))
    const byCode = new Map()
    plants.forEach((plant) => {
        const code = codeOf(plant)
        if (!code || !consider(code)) return
        byCode.set(code, {
            code,
            fleets: Object.fromEntries(fleets.map(({ key }) => [key, createTally()])),
            name: plant.plantName || plant.plant_name || ''
        })
    })
    fleets.forEach((fleet) =>
        assets[fleet.key].forEach((asset) => {
            const tally = byCode.get(String(asset.plantCode || '').trim())?.fleets[fleet.key]
            if (!tally || GONE.includes(asset.status)) return
            tallyAsset(tally, asset, fleet, counts[fleet.key]?.[asset.id]?.issues || 0)
        })
    )
    operators.forEach((operator) => {
        if (operator.status !== 'Active') return
        const fleet = fleets.find(({ position }) => position && position === operator.position)
        const tally = fleet && byCode.get(String(operator.plantCode || '').trim())?.fleets[fleet.key]
        if (tally) tally.activeDrivers++
    })
    return [...byCode.values()]
}

/** Adds tallies up: lists are joined and numbers summed. */
export function addTallies(tallies) {
    return tallies.reduce((sum, tally) => {
        Object.keys(sum).forEach((key) => {
            sum[key] = Array.isArray(sum[key]) ? sum[key].concat(tally[key]) : sum[key] + tally[key]
        })
        return sum
    }, createTally())
}

/** Trucks that can't run count first, then open issues, overdue service and trucks not verified. */
export function compareWorstFirst(a, b) {
    return (
        b.shop.length + b.noDriver.length - (a.shop.length + a.noDriver.length) ||
        b.issueCount - a.issueCount ||
        b.overdue.length - a.overdue.length ||
        b.unverified.length - a.unverified.length ||
        comparePlantCodes(a, b)
    )
}

export const comparePlantCodes = (a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })

/** When each asset last went into the shop, from its status history. */
export function lastShopMoves(historyByFleet) {
    const moves = new Map()
    Object.values(historyByFleet)
        .flat()
        .forEach((record) => {
            if (record.new_value !== 'In Shop') return
            const id =
                record.mixer_id ?? record.tractor_id ?? record.trailer_id ?? record.equipment_id ?? record.truck_id
            if (!moves.has(id) || record.changed_at > moves.get(id)) moves.set(id, record.changed_at)
        })
    return moves
}

/** Whole days since a date, counting the first day as one. Null when there is no date. */
export const daysSince = (date) =>
    date ? Math.max(1, Math.floor((Date.now() - new Date(date).getTime()) / MS_PER_DAY)) : null
