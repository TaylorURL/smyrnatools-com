// @ts-ignore
import type { ReportSet, ReportTable } from '../../models/aujs/AujsReport.ts'
// @ts-ignore
import {
    DROPPED_COLUMNS,
    EXTRA_PRODUCT_PATTERN,
    MAIN_PRODUCT_TYPE,
    REPORT_COLUMNS,
    REPORT_PLANTS
} from '../../constants/aujs/AujsReportConstants.ts'
// @ts-ignore
import { addDays } from './AujsReportScheduleUtility.ts'

type Row = Record<string, string>

const text = (value: unknown): string | null => String(value ?? '').trim() || null
const numberOf = (value: unknown): number | null => {
    const clean = String(value ?? '')
        .replace(/,/g, '')
        .trim()
    return clean && Number.isFinite(Number(clean)) ? Number(clean) : null
}
const join = (...parts: unknown[]) => text(parts.map(text).filter(Boolean).join(' '))

/** Our code for a plant as AUJS writes it, "14003 - BAYTOWN A". Null for a plant outside the district. */
export function reportPlant(description: unknown): string | null {
    const code = String(description ?? '')
        .trim()
        .split(/\s/)[0]
        .toUpperCase()
    return REPORT_PLANTS.get(code) ?? null
}

/** "9/25/2026 3:00:00 AM" as "2026-09-25T03:00:00", still the plant's local time. */
export function localStamp(value: unknown): string | null {
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2}):(\d{2}) ([AP])M$/i.exec(String(value ?? '').trim())
    if (!m) return null
    const pad = (n: unknown) => String(n).padStart(2, '0')
    const hour = (Number(m[4]) % 12) + (m[7].toUpperCase() === 'P' ? 12 : 0)
    return `${m[3]}-${pad(m[1])}-${pad(m[2])}T${pad(hour)}:${m[5]}:${m[6]}`
}

/** A truck's time, or null for one far from the ship date: AUJS holds a few stamped weeks later. */
function stampNear(value: unknown, day: string): string | null {
    const at = localStamp(value)
    return at && at >= `${addDays(day, -1)}T12:00:00` && at < `${addDays(day, 2)}T12:00:00` ? at : null
}

/** AUJS writes a length of time as a clock time on 12/30/1899. */
function durationMinutes(value: unknown): number | null {
    const at = localStamp(value)
    if (!at?.startsWith('1899-12-30')) return null
    return Number(at.slice(11, 13)) * 60 + Number(at.slice(14, 16))
}

/** The reports as sent, or what is wrong with them. A report with no rows may come without headings. */
export function readReportSet(body: any): ReportSet | string {
    const set: Record<string, ReportTable> = {}
    for (const [name, needed] of Object.entries(REPORT_COLUMNS)) {
        const table = body?.reports?.[name]
        if (!Array.isArray(table?.columns) || !Array.isArray(table?.rows)) return `${name} was not sent`
        const columns = table.columns.map(String)
        if (table.rows.length && !needed.every((column) => columns.includes(column))) {
            return `${name} has a new layout`
        }
        if (!table.rows.every((row: unknown) => Array.isArray(row) && row.length === columns.length)) {
            return `${name} has a broken row`
        }
        const kept = columns.map((_: string, i: number) => i).filter((i: number) => !DROPPED_COLUMNS.has(columns[i]))
        set[name] = {
            columns: kept.map((i: number) => columns[i]),
            rows: table.rows.map((row: unknown[]) => kept.map((i: number) => String(row[i] ?? '')))
        }
    }
    const only = (table: ReportTable, ...plantColumns: string[]) => {
        const at = plantColumns.map((column) => table.columns.indexOf(column)).filter((i) => i >= 0)
        table.rows = table.rows.filter((row) => at.some((i) => reportPlant(row[i])))
    }
    only(set.orders, 'PlantDescription')
    only(set.tickets, 'Plant_Description', 'Ticketed_Plant_Description')
    // A driver row names only the plant that shipped, so one is also kept for a ticket kept above.
    const tickets = new Set(
        rowsOf(set.tickets).map((row) => ticketKey(row.Ticketed_Plant_Description, row.Ticket_Number))
    )
    const { columns, rows } = set.drivers
    const [plantAt, numberAt] = [columns.indexOf('PlantDescription'), columns.indexOf('TicketNumber')]
    set.drivers.rows = rows.filter(
        (row) => tickets.has(ticketKey(row[plantAt], row[numberAt])) || reportPlant(row[plantAt])
    )
    return set as unknown as ReportSet
}

function rowsOf({ columns, rows }: ReportTable): Row[] {
    return rows.map((row) => Object.fromEntries(columns.map((column, i) => [column, row[i]])))
}

function ticketKey(plant: unknown, number: unknown): string {
    return `${String(plant ?? '').trim()}|${String(number ?? '').trim()}`
}

/** Rows for `aujs_orders`: one for each product on each order, the extras marked. */
export function orderRows(set: ReportSet) {
    const lines = new Map<string, number>()
    return rowsOf(set.orders).map((row) => {
        const line = (lines.get(row.OrderId) ?? 0) + 1
        lines.set(row.OrderId, line)
        return {
            address: join(row.JobAddress1, row.JobAddress3),
            customer: text(row.CustomerName),
            customer_number: text(row.CustomerNumber),
            interval_minutes: durationMinutes(row.ScheduleLoadIntervalTime),
            is_extra: String(row.ProductTypeId).trim() !== MAIN_PRODUCT_TYPE,
            job_number: text(row.JobCustomerJobNumber),
            line,
            load_size: numberOf(row.ProductLoadSize),
            order_id: numberOf(row.OrderId),
            order_number: text(row.OrderNumber),
            plant_code: reportPlant(row.PlantDescription),
            po_number: text(row.JobCustomerPONumber),
            price: numberOf(row.ProductPrice),
            product: text(row.ProductDescription),
            product_number: text(row.ProductNumber),
            quantity: numberOf(row.ProductQuantity),
            slump: text(row.ProductSlump),
            start_at: localStamp(row.ScheduleStartAt),
            status: text(row.OrderStatusSymbol),
            taken_by: text(row.OrderReceiverName),
            to_job_minutes: durationMinutes(row.ScheduleTravelToJobTime),
            usage: text(row.UsageTypeDescription)
        }
    })
}

/** Rows for `aujs_tickets`: one for each load, with its concrete picked out of the ticket's products.
 *  AUJS triples the lines of an order scheduled three times, so a product counts once a ticket. The
 *  times come from the driver report, the only one that dates them; a ticket it lacks is an error. */
export function ticketRows(set: ReportSet, day: string): Record<string, unknown>[] | string {
    const types = new Map(
        rowsOf(set.orders).map((row) => [`${row.OrderId}|${row.ProductNumber.trim()}`, row.ProductTypeId.trim()])
    )
    const drivers = new Map(rowsOf(set.drivers).map((row) => [ticketKey(row.PlantDescription, row.TicketNumber), row]))
    const tickets = new Map<string, Row[]>()
    for (const row of rowsOf(set.tickets)) {
        const lines = tickets.get(row.Ticket_ID) ?? []
        if (!lines.some((line) => line.Product_Number === row.Product_Number)) lines.push(row)
        tickets.set(row.Ticket_ID, lines)
    }
    const ticketed = new Set(
        [...tickets.values()].map(([row]) => ticketKey(row.Ticketed_Plant_Description, row.Ticket_Number))
    )
    if ([...drivers.keys()].some((key) => !ticketed.has(key))) return 'a ticket is missing from the ticket report'
    const isMain = (line: Row) => {
        const number = line.Product_Number.trim()
        const type = types.get(`${line.Customer_Order_ID}|${number}`)
        return type ? type === MAIN_PRODUCT_TYPE : !!number && !EXTRA_PRODUCT_PATTERN.test(number)
    }
    const out: Record<string, unknown>[] = []
    for (const [id, lines] of tickets) {
        const [first] = lines
        const driver = drivers.get(ticketKey(first.Ticketed_Plant_Description, first.Ticket_Number))
        if (!driver) return 'a ticket is missing from the driver report'
        const main = lines.find(isMain)
        out.push({
            address: join(first.Job_Address_1, first.Job_Address_2, first.Job_Address_3),
            at_job_at: stampNear(driver.ArrivedJobAt, day),
            at_plant_at: stampNear(driver.ArrivedPlantAt, day),
            customer: text(first.Customer_Name),
            customer_number: text(first.Customer_Number),
            driver: text(driver.EmployeeName),
            driver_number: text(first.Driver_Number),
            extras: lines
                .filter((line) => line !== main)
                .map((line) => ({
                    number: text(line.Product_Number),
                    product: text(line.Product_Description),
                    quantity: numberOf(line.Quantity)
                })),
            job_number: text(first.Job_Number),
            loaded_at: stampNear(driver.LoadedAt, day),
            order_id: numberOf(first.Customer_Order_ID),
            order_number: text(first.Order_Number),
            order_plant_code: reportPlant(first.Plant_Description),
            plant_code: reportPlant(first.Ticketed_Plant_Description),
            po_number: text(first.Customer_PO_Number),
            product: text(main?.Product_Description),
            product_number: text(main?.Product_Number),
            ticket_id: numberOf(id),
            ticket_number: text(first.Ticket_Number),
            ticketed_at: stampNear(driver.TicketedAt, day),
            to_job_at: stampNear(driver.ToJobAt, day),
            to_plant_at: stampNear(driver.ToPlantAt, day),
            truck: text(first.Truck_Number),
            unload_end_at: stampNear(driver.FinishedUnloadAt, day),
            unload_start_at: stampNear(driver.StartedUnloadAt, day),
            yards: numberOf(main?.Quantity) ?? 0
        })
    }
    return out
}

/** A value that starts like a formula gets a leading quote, so a spreadsheet never runs it. */
function csvCell(value: string): string {
    const safe = /^[=+@\t\r]|^-(?!\d)/.test(value) ? `'${value}` : value
    return `"${safe.replace(/"/g, '""')}"`
}

export function toCsv({ columns, rows }: ReportTable): string {
    return [columns, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}
