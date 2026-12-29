/** A plant used this many more operators than it needed before the day counts as overstaffed. */
const EXTRA_OPERATORS = 2
/** A plant is regularly short once it was short on this share of the days it ran, over at least this many. */
export const REGULAR_SHARE = 1 / 3
export const REGULAR_DAYS = 10

function median(values) {
    if (!values.length) return null
    const sorted = [...values].sort((a, b) => a - b)
    const middle = Math.floor(sorted.length / 2)
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function average(values) {
    return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null
}

/** One plant's day with its result: `short` counts operators needed beyond the plant's own, `extra` the ones used
 *  beyond what was needed. A day can be both, when borrowed operators outnumbered the need. */
function staffingDay({ day, loads, needed, own, plant_code: code, used, yards }) {
    return {
        code,
        day,
        extra: used - needed >= EXTRA_OPERATORS ? used - needed : 0,
        loads,
        needed,
        own,
        short: Math.max(0, needed - own),
        used,
        yards: yards === null || yards === undefined ? null : Number(yards)
    }
}

/** One row per plant in the order given. Its figures cover the window's days; whether it is regularly short is
 *  judged on the 30 days up to its end, so a short period never decides it. */
export function staffingRows(plants, days, { end, recentStart, start }) {
    const byPlant = new Map()
    for (const row of days) {
        const day = staffingDay(row)
        if (byPlant.has(day.code)) byPlant.get(day.code).push(day)
        else byPlant.set(day.code, [day])
    }
    return plants.map(({ plant_code: code, plant_name: name }) => {
        const all = (byPlant.get(code) || []).filter((day) => day.day <= end)
        const recent = all.filter((day) => day.day >= recentStart)
        const shown = all.filter((day) => day.day >= start)
        const recentShort = recent.filter((day) => day.short)
        const shownShort = shown.filter((day) => day.short)
        const withYards = shown.filter((day) => day.yards !== null)
        const operatorDays = withYards.reduce((total, day) => total + day.used, 0)
        return {
            code,
            days: shown,
            daysRun: shown.length,
            extraDays: shown.filter((day) => day.extra).length,
            loads: shown.reduce((total, day) => total + day.loads, 0),
            name: name || code,
            needed: average(shown.map((day) => day.needed)),
            own: all.length ? all[0].own : null,
            recentDays: recent,
            regularlyShort: recent.length >= REGULAR_DAYS && recentShort.length / recent.length >= REGULAR_SHARE,
            shortBy: median(shownShort.map((day) => day.short)),
            shortDays: shownShort.length,
            shortShare: shown.length ? Math.round((shownShort.length / shown.length) * 100) : null,
            used: average(shown.map((day) => day.used)),
            yardsPerOperator: operatorDays
                ? withYards.reduce((total, day) => total + day.yards, 0) / operatorDays
                : null
        }
    })
}

/** The plants that ran in the period, most often short first, each in the band its share of short days puts it in. */
export function staffingStandings(rows) {
    return rows
        .filter((row) => row.daysRun)
        .map((row) => {
            const often = row.shortDays / row.daysRun >= REGULAR_SHARE
            return { ...row, band: often ? 'often' : row.shortDays ? 'some' : 'never' }
        })
        .sort((a, b) => b.shortDays / b.daysRun - a.shortDays / a.daysRun || (b.shortBy || 0) - (a.shortBy || 0))
}

/** The rows added up, counting one plant on one day as a plant day. */
export function staffingSummary(rows) {
    const sum = (field) => rows.reduce((total, row) => total + row[field], 0)
    const days = rows.flatMap((row) => row.days)
    return {
        extraDays: sum('extraDays'),
        needed: days.reduce((total, day) => total + day.needed, 0),
        plantDays: days.length,
        regularlyShort: rows.filter((row) => row.regularlyShort).length,
        shortDays: sum('shortDays'),
        used: days.reduce((total, day) => total + day.used, 0)
    }
}

/** "4" or "2.5", for a median of operators. */
export function operatorCount(value) {
    return String(Math.round(value * 10) / 10)
}
