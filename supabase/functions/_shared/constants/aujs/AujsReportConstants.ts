/** The Houston district's plants by the code AUJS writes in front of a plant's name. Rows for any other
 *  plant are never stored. */
export const REPORT_PLANTS = new Map([
    ['14001', '401'],
    ['14002', '402'],
    ['14003', '403'],
    ['14004', '404'],
    ['14005', '405'],
    ['14006', '406'],
    ['14007', '407'],
    ['14008', '408'],
    ['14008B', '409'],
    ['14010', '410'],
    ['14053', '453'],
    ['14055', '455'],
    ['14061', '461'],
    ['14068', '468']
])

/** The columns each report must have. A report missing one has changed its layout and is refused. */
export const REPORT_COLUMNS = {
    drivers: ['TicketNumber', 'PlantDescription', 'EmployeeName', 'TicketedAt', 'LoadedAt', 'ArrivedPlantAt'],
    orders: ['OrderId', 'OrderNumber', 'PlantDescription', 'ProductTypeId', 'ProductNumber', 'ProductQuantity'],
    tickets: ['Ticket_ID', 'Ticket_Number', 'Ticketed_Plant_Description', 'Product_Number', 'Quantity', 'Truck_Number']
}

/** Never stored, in the tables or the files. */
export const DROPPED_COLUMNS = new Set(['CustomerPhoneNumber', 'JobPhoneNumber'])

export const REPORT_BUCKET = 'aujs-reports'

/** AUJS's type for the main product on an order; every other type is an extra. */
export const MAIN_PRODUCT_TYPE = '1'
/** Extras as AUJS numbers them, for a ticket whose order is not in the order report: SC-0000 and
 *  CHG-FEE-00000, E1C, or four digits or fewer. */
export const EXTRA_PRODUCT_PATTERN = /^(?:[A-Z]+(?:-[A-Z]+)*-\d+|E\d[A-Z]|\d{1,4})$/i

/** Missed days are looked for this far back. */
export const LOOK_BACK_DAYS = 14
/** The day before is ready from 6 AM, and history is read from 5 PM to 11 PM, plant time. */
export const DAILY_FROM_MINUTES = 6 * 60
export const HISTORY_FROM_MINUTES = 17 * 60
export const READ_UNTIL_MINUTES = 23 * 60
/** A day that failed waits this long, and is given up for the date after this many tries. */
export const RETRY_AFTER_MS = 10 * 60_000
export const MAX_TRIES_A_DAY = 5
