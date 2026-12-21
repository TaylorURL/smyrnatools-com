import {
    dayStart,
    dispatchDay,
    historyFor,
    orderStatus,
    sheetTime,
    shiftDay,
    siteMinutes,
    summarize,
    yardMinutes
} from '../../utils/dispatch/DispatchReportUtility'
import { addReportHeader, alignMiddle, applyHeaderStyle, COLORS, DATA_FONT } from '../../utils/exports/ExportUtility'
import { Database } from '../database/DatabaseService'
import { createSheet, exportWorkbook, initExport } from './ExportService'

const PAGE_SIZE = 1000
const DAY = 'mm/dd/yyyy'
const TIME = 'mm/dd/yyyy h:mm AM/PM'
const WHOLE = '#,##0'
const YARDS = '#,##0.0'
const PERCENT = '0%'

const YARD_ENDINGS = {
    day_end: 'Plant Closed',
    left: 'Left the Yard',
    no_signal: 'Lost Signal',
    shut_off: 'Shut Off'
}

/** Every row the query matches, read a page at a time because the database caps one answer. */
async function readAll(query) {
    const rows = []
    for (;;) {
        const { data, error } = await query().range(rows.length, rows.length + PAGE_SIZE - 1)
        if (error) throw error
        rows.push(...data)
        if (data.length < PAGE_SIZE) return rows
    }
}

/** What Dispatch recorded for these plants from the start of `from` to the end of `to`. */
async function readHistory(plantCodes, from, to) {
    const start = dayStart(from).toISOString()
    const end = dayStart(shiftDay(to, 1)).toISOString()
    const during = (table, time, tieBreak) => () =>
        Database.from(table)
            .select('*')
            .in('plant_code', plantCodes)
            .gte(time, start)
            .lt(time, end)
            .order(time)
            .order(tieBreak)
    const [orders, yardStays, siteStays, readings] = await Promise.all([
        readAll(() =>
            Database.from('dispatch_orders')
                .select('*')
                .in('plant_code', plantCodes)
                .gte('ship_date', from)
                .lte('ship_date', to)
                .order('ship_date')
                .order('plant_code')
                .order('order_id')
        ),
        readAll(during('dispatch_yard_visits', 'started_at', 'samsara_id')),
        readAll(during('dispatch_site_visits', 'started_at', 'samsara_id')),
        readAll(during('dispatch_plant_readings', 'read_at', 'plant_code'))
    ])
    return { orders, readings, siteStays, yardStays }
}

/** Writes a header row and its rows from `top`. Each column is `[heading, width, value, format]`. */
function writeTable(ws, top, columns, rows) {
    columns.forEach(([heading, width], index) => {
        applyHeaderStyle(ws.getCell(top, index + 1), heading, 'left')
        ws.getColumn(index + 1).width = width
    })
    ws.getRow(top).height = 22
    rows.forEach((row, rowIndex) => {
        columns.forEach(([, , value, format], index) => {
            const cell = ws.getCell(top + 1 + rowIndex, index + 1)
            cell.value = value(row) ?? null
            cell.font = DATA_FONT
            cell.alignment = alignMiddle('left')
            if (format) cell.numFmt = format
        })
    })
    ws.autoFilter = { from: { column: 1, row: top }, to: { column: columns.length, row: top + rows.length } }
}

/** A sheet that is one table with its header row kept in view. */
function addTableSheet(wb, name, columns, rows) {
    const ws = createSheet(wb, name, { columns: [] })
    writeTable(ws, 1, columns, rows)
    ws.views = [{ state: 'frozen', ySplit: 1 }]
}

const figureColumns = (limit) => [
    ['Yards Ordered', 14, (r) => r.yardsOrdered, YARDS],
    ['Yards Shipped', 14, (r) => r.yardsShipped, YARDS],
    ['Yards Remaining', 16, (r) => r.yardsRemaining, YARDS],
    ['Orders', 9, (r) => r.orders, WHOLE],
    ['Orders Behind', 14, (r) => r.lateOrders, WHOLE],
    ['Most Minutes Behind', 20, (r) => r.worstLate, WHOLE],
    ['Yard Stays', 11, (r) => r.yardStays, WHOLE],
    [`Yard Stays Under ${limit} Minutes`, 28, (r) => r.score, PERCENT],
    [`Yard Stays Over ${limit} Minutes`, 28, (r) => r.overLimit, WHOLE],
    ['Average Yard Minutes', 21, (r) => r.averageYard, WHOLE],
    ['Longest Yard Minutes', 21, (r) => r.longestYard, WHOLE],
    ['Job Site Stays', 14, (r) => r.siteStays, WHOLE],
    ['Job Site Stays Over 1 Hour', 25, (r) => r.delayed, WHOLE],
    ['Longest Job Site Minutes', 24, (r) => r.longestSite, WHOLE]
]

/** Downloads the Dispatch report for these plants and days as a spreadsheet: a summary by plant, the
 *  same figures by day, then every order, yard stay, job site stay and plant reading behind them. */
export async function exportDispatchReport({ from, limit, plants, to }) {
    const history = await readHistory(
        plants.map((plant) => plant.plant_code),
        from,
        to
    )
    const now = Date.now()
    const names = new Map(plants.map((plant) => [plant.plant_code, String(plant.plant_name).trim()]))
    const figures = figureColumns(limit)
    const plantColumns = [
        ['Plant', 9, (r) => r.plant_code],
        ['Plant Name', 24, (r) => names.get(r.plant_code)]
    ]
    const asDay = (day) => new Date(`${day}T00:00:00Z`)

    const byPlant = plants.map((plant) => ({
        plant_code: plant.plant_code,
        ...summarize(historyFor(history, plant.plant_code), limit, now)
    }))
    const days = new Set([
        ...history.orders.map((order) => order.ship_date),
        ...[...history.yardStays, ...history.siteStays].map((stay) => dispatchDay(stay.started_at))
    ])
    const byDay = [...days].sort().flatMap((day) =>
        plants
            .map((plant) => ({ day, plant, rows: historyFor(history, plant.plant_code, day) }))
            .filter(({ rows }) => rows.orders.length || rows.yardStays.length || rows.siteStays.length)
            .map(({ plant, rows }) => ({ day, plant_code: plant.plant_code, ...summarize(rows, limit, now) }))
    )

    const { logoBase64, wb } = await initExport({ subject: 'Dispatch Report' })
    const summary = createSheet(wb, 'Summary', { columns: [] })
    const range = [from, to].map((day) =>
        asDay(day).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })
    )
    const top = addReportHeader(summary, wb, {
        logoBase64,
        subtitle: from === to ? range[0] : `${range[0]} to ${range[1]}`,
        title: 'Dispatch Report'
    })
    const everyPlant = { plant_code: 'All Plants', ...summarize(history, limit, now) }
    writeTable(
        summary,
        top,
        [...plantColumns, ['Days With Orders', 17, (r) => r.orderDays, WHOLE], ...figures],
        [...byPlant, everyPlant]
    )
    summary.getColumn(1).width = 12
    const totalRow = top + byPlant.length + 1
    for (let column = 1; column <= figures.length + plantColumns.length + 1; column++) {
        const cell = summary.getCell(totalRow, column)
        cell.font = { ...DATA_FONT, bold: true, color: { argb: COLORS.slate900 } }
        cell.border = { top: { color: { argb: COLORS.brand }, style: 'medium' } }
    }
    // The total stays at the bottom however the plants are sorted.
    summary.autoFilter = {
        from: { column: 1, row: top },
        to: { column: figures.length + plantColumns.length + 1, row: totalRow - 1 }
    }

    addTableSheet(wb, 'Daily', [['Day', 13, (r) => asDay(r.day), DAY], ...plantColumns, ...figures], byDay)
    addTableSheet(
        wb,
        'Orders',
        [
            ['Day', 13, (r) => asDay(r.ship_date), DAY],
            ...plantColumns,
            ['Order', 9, (r) => r.order_number],
            ['Customer', 36, (r) => r.customer],
            ['Status', 15, orderStatus],
            ['Yards Ordered', 14, (r) => Number(r.ordered), YARDS],
            ['Yards Shipped', 14, (r) => Number(r.shipped), YARDS],
            ['Yards Remaining', 16, (r) => Number(r.remaining), YARDS],
            ['Loads Ticketed', 15, (r) => r.loads_ticketed, WHOLE],
            ['First Load Due on Job', 21, (r) => sheetTime(r.first_on_job), TIME],
            ['First Load Ticketed', 21, (r) => sheetTime(r.first_shipped_at), TIME],
            ['Finished Loading', 21, (r) => sheetTime(r.finished_at), TIME],
            ['Loads Behind', 13, (r) => r.late_loads.length, WHOLE],
            ['Most Minutes Behind', 20, (r) => r.max_minutes_late, WHOLE]
        ],
        history.orders
    )
    addTableSheet(
        wb,
        'Yard Stays',
        [
            ...plantColumns,
            ['Truck', 12, (r) => r.truck_name],
            ['Operator', 26, (r) => r.operator_name],
            ['In Yard', 21, (r) => sheetTime(r.started_at), TIME],
            ['Out', 21, (r) => sheetTime(r.ended_at), TIME],
            ['Minutes', 10, yardMinutes, WHOLE],
            [`Over ${limit} Minutes`, 17, (r) => (yardMinutes(r) > limit ? 'Yes' : 'No')],
            ['How It Ended', 17, (r) => (r.ended_at ? YARD_ENDINGS[r.ended_by] : 'Still in the Yard')]
        ],
        history.yardStays.filter((stay) => yardMinutes(stay) >= 1)
    )
    addTableSheet(
        wb,
        'Job Site Stays',
        [
            ...plantColumns,
            ['Truck', 12, (r) => r.truck_name],
            ['Operator', 26, (r) => r.operator_name],
            ['Address', 48, (r) => r.site_address],
            ['Arrived', 21, (r) => sheetTime(r.started_at), TIME],
            ['Left', 21, (r) => sheetTime(r.ended_at), TIME],
            ['Minutes', 10, (r) => siteMinutes(r, now), WHOLE],
            ['Over 1 Hour', 13, (r) => (siteMinutes(r, now) >= 60 ? 'Yes' : 'No')]
        ],
        history.siteStays
    )
    addTableSheet(
        wb,
        'Every 15 Minutes',
        [
            ['Time', 21, (r) => sheetTime(r.read_at), TIME],
            ...plantColumns,
            ['Total Yardage', 14, (r) => r.yards_total, YARDS],
            ['Remaining Yardage', 18, (r) => r.yards_remaining, YARDS],
            ['Jobs Behind', 13, (r) => r.jobs_behind, WHOLE],
            ['Minutes Behind', 15, (r) => r.minutes_late, WHOLE],
            ['Trucks in Rotation', 18, (r) => r.trucks_loading + r.trucks_on_road + r.trucks_on_site, WHOLE],
            ['Loading', 10, (r) => r.trucks_loading, WHOLE],
            ['On the Road', 13, (r) => r.trucks_on_road, WHOLE],
            ['On a Job Site', 14, (r) => r.trucks_on_site, WHOLE],
            ['Waiting in Yard', 16, (r) => r.trucks_waiting, WHOLE],
            ['Waiting Over 20 Minutes', 24, (r) => r.trucks_waiting_over_20, WHOLE],
            ['On Site Over 1 Hour', 20, (r) => r.trucks_delayed, WHOLE]
        ],
        history.readings
    )
    await exportWorkbook(wb, `Dispatch Report ${from === to ? from : `${from} to ${to}`}.xlsx`)
}
