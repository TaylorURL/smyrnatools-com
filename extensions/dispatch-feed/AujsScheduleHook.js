// Runs inside AUJS's own page. It notes the headers the page itself sends to its API, keeping them in
// this page only, and when the feed script in the same tab asks, reads the day's load schedule and
// orders for every district plant, and the day's tickets, with them: GET only, the same requests the
// Load Scheduler and Ticket Inquiry make. Only what it reads leaves this page; the headers never do.

;(() => {
    const KEPT_HEADERS = ['Authorization', 'database', 'seat_token']
    const PLANT_IDS = '401,402,403,405,406,407,408,410,453,455,461,468'
    /** Each AUJS screen names itself in its requests, and AUJS refuses a list asked for under another's name. */
    const LOAD_SCHEDULING_FORM_ID = '17000'
    const TICKET_INQUIRY_FORM_ID = '222000'
    /** Tickets are one long list for the whole state, so they are read less often than the rest. */
    const TICKETS_EVERY_MS = 2 * 60 * 1000
    /** AUJS ticket statuses. A truck carries its load from Loaded through To Job. */
    const LOADED = 2
    const TO_JOB = 3
    const headers = {}
    /** When each ticket was loaded, by ticket id. */
    const loadedAt = new Map()
    let ticketsReadAt = 0

    const setRequestHeader = XMLHttpRequest.prototype.setRequestHeader
    XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
        if (KEPT_HEADERS.includes(name)) headers[name] = value
        return setRequestHeader.apply(this, arguments)
    }

    function localDate(date) {
        const pad = (n) => String(n).padStart(2, '0')
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    }

    /** AUJS times carry no zone and are the plant's local time, as on this computer. */
    function toIso(value) {
        const date = new Date(value)
        return Number.isNaN(date.getTime()) ? null : date.toISOString()
    }

    function get(path, formId) {
        return fetch(`${location.protocol}//${location.hostname}:8484/api/v1/${path}`, {
            headers: { ...headers, Accept: 'application/json', form_id: formId }
        })
    }

    /** One of the Load Scheduler's lists for today: `{ rows }`, or the `status` and `detail` of why not.
     *  AUJS sends a list with nothing on it as a count of 0 and no data. */
    async function readReport(name) {
        const res = await get(
            `reports/${name}?shipDate=${localDate(new Date())}&plantIds=${PLANT_IDS}&systemTypeId=1`,
            LOAD_SCHEDULING_FORM_ID
        )
        if (res.status === 401 || res.status === 403)
            return { detail: `AUJS answered ${res.status}`, status: 'signed_out' }
        if (!res.ok) return { detail: `AUJS answered ${res.status}`, status: 'error' }
        const json = await res.json()
        const rows = Array.isArray(json) ? json : json?.count === 0 ? (json.data ?? []) : json?.data
        return Array.isArray(rows) ? { rows } : { detail: `AUJS returned no ${name}`, status: 'error' }
    }

    /** Today's orders with yards ordered and shipped: those with a load ticketed, then those with none.
     *  Null when AUJS did not return both lists, so half a day is never taken for all of it. */
    async function readOrders(inProgress) {
        const [progress, unshipped] = await Promise.all([inProgress, readReport('unshipped-orders').catch(() => ({}))])
        if (!progress.rows || !unshipped.rows) return null
        const order = (row, fields) => ({
            customer: String(row.customerName || '').trim(),
            notes: String(row.dispatchNotes || '').slice(0, 200),
            ...fields
        })
        return [
            ...progress.rows.map((row) =>
                order(row, {
                    id: row.orderId,
                    ordered: Number(row.scheduleQuantity) || 0,
                    plant: String(row.scheduledPlantId ?? ''),
                    shipped: Number(row.ticketedQuantity) || 0,
                    status: 'in_progress'
                })
            ),
            ...unshipped.rows.map((row) =>
                order(row, {
                    id: row.id,
                    ordered: Number(row.quantity) || 0,
                    plant: String(row.plantId ?? ''),
                    shipped: 0,
                    status: String(row.symbol || '')
                })
            )
        ]
    }

    /** When each truck finished loading the load it is carrying, by truck name: the loaded time on its
     *  ticket, not the time it was ticketed. AUJS gives only the time of a ticket's newest status, so the
     *  loaded time is kept for when the ticket moves on. Null when AUJS did not return the orders in
     *  progress. */
    async function readLoaded(inProgress) {
        const { rows } = await inProgress
        if (!rows) return null
        const trucks = {}
        for (const load of rows.flatMap((row) => row.loads || [])) {
            const statusAt = toIso(load.statusTime)
            const truck = String(load.truckNumber || '').trim()
            if (![LOADED, TO_JOB].includes(load.ticketStatus) || !truck || !statusAt) continue
            if (load.ticketStatus === LOADED || !loadedAt.has(load.ticketId)) loadedAt.set(load.ticketId, statusAt)
            const at = loadedAt.get(load.ticketId)
            if (!(trucks[truck] >= at)) trucks[truck] = at
        }
        return trucks
    }

    /** Today's tickets that were not voided, added up for each order at each plant that loaded it: its
     *  yards, its loads, when the first and last were ticketed, and the last time each truck loaded. Null
     *  between readings, and when AUJS did not return the whole list. */
    async function readTickets() {
        if (Date.now() - ticketsReadAt < TICKETS_EVERY_MS) return null
        const day = localDate(new Date())
        const res = await get(
            'inquiry/tickets?systemTypeId=1&billingTypeId=0&chargeOrderFlag=-1' +
                `&orderShipDateFrom=${day}&orderShipDateFromCheckbox=true` +
                `&orderShipDateThru=${day}&orderShipDateThruCheckbox=true`,
            TICKET_INQUIRY_FORM_ID
        )
        if (!res.ok) return null
        const json = await res.json()
        if (!Array.isArray(json?.data) || json.hasMore) return null
        const groups = new Map()
        for (const ticket of json.data) {
            const at = toIso(ticket.ticketDateTime)
            const yards = Number(ticket.primaryProductQuantity) || 0
            if (ticket.ticketVoided || !at || yards <= 0) continue
            const plant = String(ticket.plantDescription || '').trim()
            const truck = String(ticket.truckDescription || '').trim()
            const key = `${ticket.orderId}|${plant}`
            const group = groups.get(key)
            if (!group) {
                const customer = String(ticket.customerName || '').trim()
                groups.set(key, {
                    customer,
                    first: at,
                    last: at,
                    loads: 1,
                    orderId: ticket.orderId,
                    plant,
                    trucks: truck ? { [truck]: at } : {},
                    yards
                })
                continue
            }
            if (truck && !(group.trucks[truck] >= at)) group.trucks[truck] = at
            group.loads += 1
            group.yards += yards
            if (at < group.first) group.first = at
            if (at > group.last) group.last = at
        }
        ticketsReadAt = Date.now()
        return [...groups.values()]
    }

    /** The load schedule holds one row per order, its next load; `quantity` is the yards the order has
     *  left, not the size of that load. */
    async function readLoads() {
        if (!headers.Authorization) return { detail: 'AUJS has not loaded yet', status: 'waiting' }
        const inProgress = readReport('orders-in-progress').catch(() => ({}))
        const [schedule, orders, tickets, loaded] = await Promise.all([
            readReport('load-schedules'),
            readOrders(inProgress),
            readTickets().catch(() => null),
            readLoaded(inProgress).catch(() => null)
        ])
        if (!schedule.rows) return schedule
        const loads = schedule.rows.map((row) => {
            const onJob = toIso(row.onJob)
            const leadMinutes =
                (Number(row.batchTimeMinutes) || 0) +
                (Number(row.yardWashTimeMinutes) || 0) +
                (Number(row.travelToJobMinutes) || 0)
            return {
                customer: String(row.customerName || '').trim(),
                notes: String(row.dispatchNotes || '').slice(0, 200),
                leaveBy: onJob ? new Date(new Date(onJob).getTime() - leadMinutes * 60000).toISOString() : null,
                load: Number(row.scheduleLoadId) || null,
                onJob,
                order: row.orderNumber,
                orderId: row.orderId,
                quantity: Number(row.quantity) || 0,
                plant: String(row.ticketedPlantId ?? ''),
                status: String(row.scheduleStatusSymbol || ''),
                ticketed: Number(row.loadsTicketed) || 0
            }
        })
        return { loads, ...(loaded && { loaded }), ...(orders && { orders }), ...(tickets && { tickets }) }
    }

    window.addEventListener('message', async (event) => {
        if (event.source !== window || event.origin !== location.origin) return
        if (event.data?.type !== 'dispatch-aujs-read') return
        let result
        try {
            result = await readLoads()
        } catch (error) {
            result = { detail: String(error?.message || error), status: 'error' }
        }
        window.postMessage({ ...result, id: event.data.id, type: 'dispatch-aujs-result' }, location.origin)
    })
})()
