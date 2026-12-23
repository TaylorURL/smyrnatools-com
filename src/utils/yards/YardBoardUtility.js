import { YARD_GROUPS, YARD_MARKS } from '../../constants/yards/YardBoardConstants'
import AssetStatsUtility, { SHOP_SUB_LABELS } from '../statistics/AssetStatisticsUtility'
import VerifiedUtility from '../verifications/VerifiedUtility'

const MS_PER_DAY = 86400000
const byNumber = (a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })
const byShopStay = (a, b) => (b.days ?? 0) - (a.days ?? 0) || byNumber(a, b)

const daysSince = (date) => {
    const time = date ? new Date(date).getTime() : NaN
    return Number.isFinite(time) ? Math.max(1, Math.floor((Date.now() - time) / MS_PER_DAY)) : null
}

/** One truck as the board draws it. `since` is when it took its current status, and `driver` the
 *  operator record behind `assignedOperator`, when they are known. */
const createTag = (fleet, item, { comments = 0, driver, issues = 0, since }) => {
    const status = item.status || 'Active'
    const inUse = status !== 'Retired' && status !== 'Sold'
    return {
        comments,
        days: daysSince(since),
        driver: driver?.name || '',
        driverMissing: Boolean(fleet.driverPosition) && status === 'Active' && !item.assignedOperator,
        hasDriver: Boolean(fleet.driverPosition && item.assignedOperator),
        id: item.id,
        issues,
        number: String(item[fleet.numberKey] || '').trim() || (fleet.named ? 'Unassigned' : 'No Number'),
        plantCode: String(item.assignedPlant || item.plantCode || '').trim(),
        serviceOverdue:
            Boolean(fleet.service) && inUse && Boolean(AssetStatsUtility.isServiceOverdue(item.lastServiceDate)),
        status,
        statusLabel: status === 'In Shop' ? SHOP_SUB_LABELS[item.shopStatus] || 'In Shop' : status,
        unverified:
            Boolean(fleet.verified) &&
            inUse &&
            !VerifiedUtility.isVerified(item.updatedLast, item.updatedAt, item.updatedBy)
    }
}

/** When each asset last changed to the status it has now, by id, from status history rows. */
const statusSinceById = (items, historyRows, idField) => {
    const statusById = new Map(items.map((item) => [item.id, item.status]))
    const since = new Map()
    historyRows.forEach((row) => {
        const id = row[idField]
        if (row.new_value !== statusById.get(id)) return
        if (!since.has(id) || row.changed_at > since.get(id)) since.set(id, row.changed_at)
    })
    return since
}

/** Operators in the fleet's driver position who are Active, counted per plant. */
const countDrivers = (operators, position) => {
    const counts = new Map()
    operators.forEach((operator) => {
        if (operator.status !== 'Active' || operator.position !== position) return
        const code = String(operator.plantCode || '').trim()
        counts.set(code, (counts.get(code) || 0) + 1)
    })
    return counts
}

/** The board's tiles: one per plant that has tags, in plant order, each with its tags grouped by
 *  status. `spareDrivers` is Active drivers less running trucks, or null when drivers don't apply. */
const groupByPlant = (fleet, tags, plants, operators) => {
    const tagsByPlant = new Map()
    tags.forEach((tag) => {
        if (!tagsByPlant.has(tag.plantCode)) tagsByPlant.set(tag.plantCode, [])
        tagsByPlant.get(tag.plantCode).push(tag)
    })
    const nameByCode = new Map(plants.map((plant) => [plant.code, plant.name]))
    const drivers = fleet.driverPosition && operators.length ? countDrivers(operators, fleet.driverPosition) : null
    return Array.from(tagsByPlant, ([code, plantTags]) => {
        const running = plantTags.filter((tag) => tag.status === 'Active').length
        return {
            code,
            groups: YARD_GROUPS.map((group) => ({
                ...group,
                tags: plantTags
                    .filter((tag) => tag.status === group.status)
                    .sort(group.status === 'In Shop' ? byShopStay : byNumber)
            })).filter((group) => group.tags.length > 0),
            name: nameByCode.get(code) || '',
            running,
            shown: plantTags.length,
            spareDrivers: drivers ? (drivers.get(code) || 0) - running : null,
            total: plantTags.filter((tag) => tag.status !== 'Retired' && tag.status !== 'Sold').length
        }
    }).sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }))
}

/** The marks that apply to a fleet type, each with how many of the tags carry it. */
const countMarks = (fleet, tags) =>
    YARD_MARKS.filter((mark) => !mark.needs || fleet[mark.needs]).map((mark) => ({
        ...mark,
        count: tags.filter(mark.test).length
    }))

/** Plants from any of the app's plant shapes, as code and name. */
const toPlantList = (plants) =>
    (plants || []).map((plant) => ({
        code: String(plant.plantCode || plant.plant_code || plant.code || '').trim(),
        name: plant.plantName || plant.plant_name || plant.name || ''
    }))

/** How far a plant is from one driver per running truck, in words. */
const describeDrivers = (spareDrivers) => {
    if (spareDrivers === null) return ''
    if (spareDrivers === 0) return 'Drivers Even'
    const count = Math.abs(spareDrivers)
    return `${count} Driver${count === 1 ? '' : 's'} ${spareDrivers < 0 ? 'Short' : 'Over'}`
}

const YardBoardUtility = {
    countMarks,
    createTag,
    describeDrivers,
    groupByPlant,
    statusSinceById,
    toPlantList
}
export default YardBoardUtility
