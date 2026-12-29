import { Database } from '../../services/database/DatabaseService'
import useDispatchQuery from './useDispatchQuery'

/** The most rows the database returns at once. A year of plant days is several times that. */
const PAGE_ROWS = 1000

async function readAll(query) {
    const rows = []
    for (;;) {
        const { data, error } = await query().range(rows.length, rows.length + PAGE_ROWS - 1)
        if (error) return { error }
        rows.push(...data)
        if (data.length < PAGE_ROWS) return { data: rows }
    }
}

/** Each plant's operators used and needed per day, over the period and the 30 days up to its end. Nothing is asked for
 *  unless `enabled`; the database answers only the IT Access role. */
export default function useDispatchStaffing({ enabled, plantCodes, refreshKey, window }) {
    const { end, hasHistory, isLive, recentStart, start } = window
    const codes = plantCodes.join(',')
    const since = start < recentStart ? start : recentStart
    const { failed, isLoading, isStale, rows } = useDispatchQuery(
        () => readAll(() => Database.rpc('dispatch_operator_staffing', { plant_codes: plantCodes, since, until: end })),
        enabled && hasHistory && codes ? `${codes} ${since} ${end}` : '',
        isLive && refreshKey
    )
    return { days: rows, failed, isLoading, isStale }
}
