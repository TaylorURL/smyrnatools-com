/** One report as the desk sends it: its headings and its rows, every value as AUJS wrote it. */
export interface ReportTable {
    columns: string[]
    rows: string[][]
}

export interface ReportSet {
    drivers: ReportTable
    orders: ReportTable
    tickets: ReportTable
}

/** A row of `aujs_report_days`: one ship date and how its last reading went. */
export interface ReportDay {
    any_time: boolean
    last_try_at: string | null
    pulled_at: string | null
    ship_date: string
    tries: number
}
