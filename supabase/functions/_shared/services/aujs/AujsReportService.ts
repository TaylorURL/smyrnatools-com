// @ts-ignore
import { LOOK_BACK_DAYS, REPORT_BUCKET } from '../../constants/aujs/AujsReportConstants.ts'
// @ts-ignore
import type { ReportDay } from '../../models/aujs/AujsReport.ts'
// @ts-ignore
import { addDays, nextReportDay, triesToday } from '../../utils/aujs/AujsReportScheduleUtility.ts'
// @ts-ignore
import { orderRows, readReportSet, ticketRows, toCsv } from '../../utils/aujs/AujsReportUtility.ts'
// @ts-ignore
import { errorResponse, jsonResponse } from '../../utils/CORSUtility.ts'
// @ts-ignore
import { localClock } from '../../utils/dispatch/DispatchClockUtility.ts'

const DAYS_TABLE = 'aujs_report_days'
const DAY_COLUMNS = 'ship_date, pulled_at, last_try_at, tries, any_time'

/** Only the accounts listed in `aujs_report_senders` may ask for a day or send one. */
export async function isReportSender(supabase: any, userId: string): Promise<boolean> {
    const { data, error } = await supabase
        .from('aujs_report_senders')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle()
    return !error && !!data
}

/** Answers with the ship date to read next, or null. */
export async function nextDay(supabase: any, headers: Record<string, string>, now: Date): Promise<Response> {
    const since = addDays(localClock(now).day, -LOOK_BACK_DAYS)
    const { data, error } = await supabase
        .from(DAYS_TABLE)
        .select(DAY_COLUMNS)
        .or(`ship_date.gte.${since},pulled_at.is.null`)
        .limit(1000)
    if (error) return errorResponse('Could not read the report days', headers, 500)
    return jsonResponse({ day: nextReportDay(data as ReportDay[], now) }, headers)
}

/** Notes a day that could not be read, so it waits before the next try. */
async function noteFailure(supabase: any, day: string, problem: string, now: Date): Promise<void> {
    const { data } = await supabase.from(DAYS_TABLE).select(DAY_COLUMNS).eq('ship_date', day).maybeSingle()
    const { error } = await supabase.from(DAYS_TABLE).upsert({
        last_try_at: now.toISOString(),
        problem: problem.slice(0, 200),
        ship_date: day,
        tries: triesToday(data ?? undefined, now) + 1
    })
    if (error) console.error('Could not note a failed report day', error.message)
}

/** Saves one ship date: its three files, then its orders and tickets, which replace the day's earlier ones
 *  in a single transaction. Nothing it answers holds a row of the reports. */
export async function saveDay(supabase: any, body: any, headers: Record<string, string>, now: Date): Promise<Response> {
    const day = String(body.day ?? '')
    if (!/^20\d{2}-\d{2}-\d{2}$/.test(day) || day >= localClock(now).day) {
        return errorResponse('day must be a past date', headers, 400)
    }
    const refuse = async (problem: string, status: number) => {
        await noteFailure(supabase, day, problem, now)
        return errorResponse(problem, headers, status)
    }
    if (body.problem) {
        await noteFailure(supabase, day, String(body.problem), now)
        return jsonResponse({ ok: true }, headers)
    }
    const set = readReportSet(body)
    if (typeof set === 'string') return await refuse(set, 422)
    const tickets = ticketRows(set, day)
    if (typeof tickets === 'string') return await refuse(tickets, 422)
    const orders = orderRows(set)

    for (const [name, table] of Object.entries(set)) {
        const { error } = await supabase.storage
            .from(REPORT_BUCKET)
            .upload(`${day.slice(0, 7)}/${day}/${name}.csv`, new Blob([toCsv(table)], { type: 'text/csv' }), {
                contentType: 'text/csv',
                upsert: true
            })
        if (error) return await refuse(`could not store the ${name} file`, 500)
    }
    const { error } = await supabase.rpc('save_aujs_report_day', { day, orders, tickets })
    if (error) {
        console.error('Could not save a report day', error.code)
        return await refuse('could not save the day', 500)
    }
    return jsonResponse({ ok: true, orders: orders.length, tickets: tickets.length }, headers)
}
