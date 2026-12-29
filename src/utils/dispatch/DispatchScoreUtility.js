/** Share of yard visits that left the clock within the limit, as a whole percent. Null with no visits. */
export function yardScore(visits, over) {
    return visits ? Math.round((100 * (visits - over)) / visits) : null
}

/** Points either side of the region's score within which a plant still counts as near it. */
export const NEAR_POINTS = 10
/** Fewer visits than this over a period, or a day, are too few to say much, so the page marks them. */
export const FEW_VISITS = 10
export const FEW_DAY_VISITS = 5

/** "14m" or "1h 05m". Time over the limit rounds up, so any visit past it shows. */
export function yardMinutes(minutes, roundUp = false) {
    const value = Number(minutes) || 0
    const total = roundUp ? Math.ceil(value) : Math.round(value)
    if (total < 60) return `${total}m`
    return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, '0')}m`
}

/** "68h", or "28m" under an hour, for time added up over many visits. */
export function yardHours(minutes) {
    return minutes < 60 ? yardMinutes(minutes, true) : `${Math.round(minutes / 60).toLocaleString()}h`
}

/** One row per plant in the order given, with its score and its rank among the plants that had visits. Equal
 *  scores rank by the least time over the limit. */
export function yardScoreRows(plants, scores) {
    const rows = plants.map(({ plant_code: code, plant_name: name }) => {
        const row = scores.get(code)
        return {
            average: row?.avg_minutes,
            code,
            longest: row?.longest_minutes,
            name: name || code,
            over: row?.idle || 0,
            overMinutes: Number(row?.over_minutes || 0),
            rank: null,
            score: yardScore(row?.visits, row?.idle),
            visits: row?.visits || 0
        }
    })
    rows.filter((row) => row.score !== null)
        .sort((a, b) => b.score - a.score || a.overMinutes - b.overMinutes)
        .forEach((row, index) => {
            row.rank = index + 1
        })
    return rows
}

/** The rows added up. The score comes from the visits themselves, not from an average of plant scores. */
export function yardScoreSummary(rows) {
    const sum = (field) => rows.reduce((total, row) => total + row[field], 0)
    const visits = sum('visits')
    const over = sum('over')
    return {
        over,
        overMinutes: sum('overMinutes'),
        plants: rows.filter((row) => row.visits).length,
        score: yardScore(visits, over),
        visits
    }
}

/** The ranked rows, best first, each with how many points it is from the region's score and the `band` that puts it
 *  in: ahead, near or behind. Plants with no visits are left out. */
export function yardStandings(rows, regionScore) {
    return rows
        .filter((row) => row.rank)
        .sort((a, b) => a.rank - b.rank)
        .map((row) => {
            const gap = row.score - regionScore
            const band = Math.abs(gap) < NEAR_POINTS ? 'near' : gap > 0 ? 'ahead' : 'behind'
            return { ...row, band, gap }
        })
}

/** Each plant's scores by day, and every day any plant had visits, oldest first, from `{ day, idle, plant_code,
 *  visits }` rows. */
export function yardScoreDays(data) {
    const byPlant = new Map()
    for (const { day, idle, plant_code: code, visits } of data) {
        if (!byPlant.has(code)) byPlant.set(code, new Map())
        byPlant.get(code).set(day, { score: yardScore(visits, idle), visits })
    }
    return { byPlant, days: [...new Set(data.map((row) => row.day))].sort() }
}
