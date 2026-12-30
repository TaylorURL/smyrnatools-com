// @ts-ignore
import type { ReportDay } from '../../models/aujs/AujsReport.ts'
// @ts-ignore
import {
    DAILY_FROM_MINUTES,
    HISTORY_FROM_MINUTES,
    LOOK_BACK_DAYS,
    MAX_TRIES_A_DAY,
    READ_UNTIL_MINUTES,
    RETRY_AFTER_MS
} from '../../constants/aujs/AujsReportConstants.ts'
// @ts-ignore
import { localClock } from '../dispatch/DispatchClockUtility.ts'

export function addDays(day: string, count: number): string {
    const date = new Date(`${day}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + count)
    return date.toISOString().slice(0, 10)
}

/** Tries made today; an earlier date's no longer count. */
export function triesToday(row: ReportDay | undefined, now: Date): number {
    if (!row?.last_try_at) return 0
    return localClock(new Date(row.last_try_at)).day === localClock(now).day ? row.tries : 0
}

/** The ship date to read next, or null when nothing is due. Each day is read the morning after, and once
 *  more the morning after that for late changes; a day missed is caught up. Older days wait in the table
 *  as rows never read, newest first, and are read in the evening unless marked `any_time`. */
export function nextReportDay(rows: ReportDay[], now: Date): string | null {
    const { day: today, minutes } = localClock(now)
    if (minutes < DAILY_FROM_MINUTES || minutes >= READ_UNTIL_MINUTES) return null
    const byDay = new Map(rows.map((row) => [row.ship_date, row]))
    const canTry = (row?: ReportDay) =>
        !row?.last_try_at ||
        (!!row.pulled_at && Date.parse(row.pulled_at) >= Date.parse(row.last_try_at)) ||
        (now.getTime() - Date.parse(row.last_try_at) >= RETRY_AFTER_MS && triesToday(row, now) < MAX_TRIES_A_DAY)

    for (let back = 1; back <= LOOK_BACK_DAYS; back++) {
        const day = addDays(today, -back)
        const row = byDay.get(day)
        const readOn = row?.pulled_at ? localClock(new Date(row.pulled_at)).day : null
        const isDue = !readOn || (back >= 2 && readOn < addDays(day, 2))
        if (isDue && canTry(row)) return day
    }
    const waiting = rows
        .filter((row) => !row.pulled_at && row.ship_date < today && canTry(row))
        .filter((row) => row.any_time || minutes >= HISTORY_FROM_MINUTES)
        .map((row) => row.ship_date)
        .sort()
    return waiting.pop() ?? null
}
