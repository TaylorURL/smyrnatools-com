/** Share of yard stays that left the clock within the limit, as a whole percent. Null with no stays. */
export function yardScore(visits, over) {
    return visits ? Math.round((100 * (visits - over)) / visits) : null
}

export function yardScoreTone(score) {
    if (score === null) return 'var(--text-secondary)'
    if (score >= 90) return 'var(--status-active)'
    if (score >= 75) return 'var(--notice-warning-strong)'
    return 'var(--status-danger)'
}

/** "14m" or "1h 05m". Time over the limit rounds up, so any stay past it shows. */
export function yardMinutes(minutes, roundUp = false) {
    const value = Number(minutes) || 0
    const total = roundUp ? Math.ceil(value) : Math.round(value)
    if (total < 60) return `${total}m`
    return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, '0')}m`
}

/** One row per plant in the order given, with its score and its rank among the plants that had stays. Equal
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

/** The rows added up. The score comes from the stays themselves, not from an average of plant scores. */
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
