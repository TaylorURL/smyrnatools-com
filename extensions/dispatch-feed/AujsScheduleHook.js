// Runs inside AUJS's own page. It notes the headers the page itself sends to its API, keeping them in
// this page only, and when the feed script in the same tab asks, reads the day's load schedule and
// orders for every district plant with them: GET only, the same requests the Load Scheduler makes.
// Only the loads and orders leave this page; the headers never do.

;(() => {
    const KEPT_HEADERS = ['Authorization', 'database', 'seat_token']
    const PLANT_IDS = '401,402,403,405,406,407,408,410,453,455,461,468'
    const LOAD_SCHEDULING_FORM_ID = '17000'
    const headers = {}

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

    /** One of the Load Scheduler's lists for today: `{ rows }`, or the `status` and `detail` of why not. */
    async function readReport(name) {
        const url =
            `${location.protocol}//${location.hostname}:8484/api/v1/reports/${name}` +
            `?shipDate=${localDate(new Date())}&plantIds=${PLANT_IDS}&systemTypeId=1`
        const res = await fetch(url, {
            headers: { ...headers, Accept: 'application/json', form_id: LOAD_SCHEDULING_FORM_ID }
        })
        if (res.status === 401 || res.status === 403)
            return { detail: `AUJS answered ${res.status}`, status: 'signed_out' }
        if (!res.ok) return { detail: `AUJS answered ${res.status}`, status: 'error' }
        const json = await res.json()
        const rows = Array.isArray(json) ? json : json?.data
        return Array.isArray(rows) ? { rows } : { detail: `AUJS returned no ${name}`, status: 'error' }
    }

    /** Today's orders with yards ordered and shipped: those with a load ticketed, then those with none.
     *  Null when AUJS did not return both lists, so half a day is never taken for all of it. */
    async function readOrders() {
        const [progress, unshipped] = await Promise.all(
            ['orders-in-progress', 'unshipped-orders'].map((name) => readReport(name).catch(() => ({})))
        )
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

    /** The load schedule holds one row per order, its next load; `quantity` is the yards the order has
     *  left, not the size of that load. */
    async function readLoads() {
        if (!headers.Authorization) return { detail: 'AUJS has not loaded yet', status: 'waiting' }
        const [schedule, orders] = await Promise.all([readReport('load-schedules'), readOrders()])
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
        return orders ? { loads, orders } : { loads }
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
