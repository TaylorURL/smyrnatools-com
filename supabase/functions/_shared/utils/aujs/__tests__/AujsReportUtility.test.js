import { expect, it } from 'vitest'

import { nextReportDay } from '../AujsReportScheduleUtility.ts'
import { orderRows, readReportSet, ticketRows, toCsv } from '../AujsReportUtility.ts'

const DAY = '2026-01-06'
const table = (rows) => ({
    columns: Object.keys(rows[0]),
    rows: rows.map((row) => Object.values(row).map(String))
})
const order = (fields) => ({
    OrderId: 7,
    OrderNumber: 12,
    CustomerName: 'Sample Builders',
    CustomerPhoneNumber: '555-0100',
    PlantDescription: '14003 - BAYTOWN A',
    ProductTypeId: 1,
    ProductNumber: '4000A',
    ProductQuantity: '20.00',
    ScheduleStartAt: '1/6/2026 3:00:00 PM',
    ScheduleTravelToJobTime: '12/30/1899 12:35:00 AM',
    ...fields
})
const line = (fields) => ({
    Ticket_ID: 900,
    Ticket_Number: 55,
    Customer_Order_ID: 7,
    Plant_Description: '14003 - BAYTOWN A',
    Ticketed_Plant_Description: '14004 - BAYTOWN B',
    Product_Number: '4000A',
    Quantity: '10.00',
    Truck_Number: 8031,
    ...fields
})
const driver = (fields) => ({
    TicketNumber: 55,
    PlantDescription: '14004 - BAYTOWN B',
    EmployeeName: 'Sample Driver',
    TicketedAt: '1/6/2026 11:50:00 PM',
    LoadedAt: '1/7/2026 12:05:00 AM',
    ArrivedPlantAt: '2/13/2026 9:00:00 AM',
    ...fields
})
const send = (orders, tickets, drivers) =>
    readReportSet({ reports: { drivers: table(drivers), orders: table(orders), tickets: table(tickets) } })

it('keeps only the Houston plants and never a phone number', () => {
    const set = send(
        [order(), order({ OrderId: 8, PlantDescription: '14072 - ELSEWHERE' })],
        [line(), line({ Ticket_ID: 901, Plant_Description: '14072 - X', Ticketed_Plant_Description: '14072 - X' })],
        [driver(), driver({ PlantDescription: '14072 - X' })]
    )
    expect([set.orders.rows.length, set.tickets.rows.length, set.drivers.rows.length]).toEqual([1, 1, 1])
    expect(toCsv(set.orders)).not.toMatch(/Phone|555-0100/)
})

it('picks the concrete line, counts a repeated line once and dates each time', () => {
    const set = send(
        [order(), order({ ProductNumber: '9001Z', ProductTypeId: 5 })],
        [line({ Product_Number: '9001Z', Quantity: '30.00' }), line(), line()],
        [driver()]
    )
    const [ticket] = ticketRows(set, DAY)
    expect(ticket).toMatchObject({
        at_plant_at: null,
        loaded_at: '2026-01-07T00:05:00',
        order_plant_code: '403',
        plant_code: '404',
        product_number: '4000A',
        ticketed_at: '2026-01-06T23:50:00',
        yards: 10
    })
    expect(ticket.extras).toHaveLength(1)
    expect(orderRows(set).map((row) => [row.line, row.is_extra, row.to_job_minutes])).toEqual([
        [1, false, 35],
        [2, true, 35]
    ])
})

it('tells an extra by its number when the order is not in the order report', () => {
    const set = send([order({ OrderId: 1 })], [line({ Product_Number: 'SC-0001' }), line()], [driver()])
    expect(ticketRows(set, DAY)[0].product_number).toBe('4000A')
})

it('refuses reports that do not agree or have changed', () => {
    expect(ticketRows(send([order()], [line()], [driver({ TicketNumber: 56 })]), DAY)).toMatch(/missing/)
    expect(ticketRows(send([order()], [line()], [driver(), driver({ TicketNumber: 56 })]), DAY)).toMatch(/missing/)
    expect(send([{ Something: 1 }], [line()], [driver()])).toMatch(/new layout/)
})

it('reads each day the next morning, once more a day later, and history only in the evening', () => {
    const at = (time) => new Date(`2026-01-20T${time}:00-06:00`)
    const row = (ship_date, pulled) => ({
        any_time: false,
        last_try_at: pulled,
        pulled_at: pulled,
        ship_date,
        tries: 0
    })
    const settled = []
    for (let d = 5; d <= 17; d++) settled.push(row(`2026-01-${String(d).padStart(2, '0')}`, '2026-01-19T13:00:00Z'))
    const before = row('2026-01-18', '2026-01-19T13:00:00Z')
    const again = row('2026-01-18', '2026-01-20T13:00:00Z')
    const yesterday = row('2026-01-19', '2026-01-20T13:00:00Z')
    expect(nextReportDay([...settled, before], at('05:59'))).toBe(null)
    expect(nextReportDay([...settled, before], at('08:00'))).toBe('2026-01-19')
    expect(nextReportDay([...settled, before, yesterday], at('08:00'))).toBe('2026-01-18')
    const waiting = row('2025-12-02', null)
    expect(nextReportDay([...settled, again, yesterday, waiting], at('08:00'))).toBe(null)
    expect(nextReportDay([...settled, again, yesterday, waiting], at('17:00'))).toBe('2025-12-02')
    const failed = { ...waiting, last_try_at: at('17:00').toISOString(), tries: 1 }
    expect(nextReportDay([...settled, again, yesterday, failed], at('17:05'))).toBe(null)
    expect(nextReportDay([...settled, again, yesterday, failed], at('17:11'))).toBe('2025-12-02')
})
