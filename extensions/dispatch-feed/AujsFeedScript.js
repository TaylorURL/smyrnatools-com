// Runs in AUJS tabs. In the one tab the feed opened, every 30 seconds during plant hours, it asks the
// page hook for the day's load schedule, orders, tickets and loaded trucks and hands them to the
// background worker. A tab still on the sign-in screen is reported as signed out; nobody is ever signed
// in from here.

;(() => {
    const INTERVAL_MS = 30000
    let busy = false

    function askPage() {
        return new Promise((resolve) => {
            // AUJS is served over plain http, where Chrome offers no crypto.randomUUID.
            const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
            const timer = setTimeout(() => finish({ detail: 'AUJS did not answer', status: 'error' }), 20000)
            function onResult(event) {
                if (event.source !== window || event.origin !== location.origin) return
                if (event.data?.type !== 'dispatch-aujs-result' || event.data.id !== id) return
                finish(event.data)
            }
            function finish(result) {
                clearTimeout(timer)
                window.removeEventListener('message', onResult)
                resolve(result)
            }
            window.addEventListener('message', onResult)
            window.postMessage({ id, type: 'dispatch-aujs-read' }, location.origin)
        })
    }

    async function tick() {
        if (busy) return
        busy = true
        try {
            const answer = await chrome.runtime.sendMessage({ type: 'dispatch-aujs-should-read' })
            if (!answer?.read) return
            const result = /sign-?in|login/i.test(location.pathname)
                ? { detail: 'AUJS is on the sign-in screen', status: 'signed_out' }
                : await askPage()
            if (result.status === 'waiting') return
            const message = result.status
                ? { detail: result.detail, status: result.status, type: 'dispatch-aujs-snapshot' }
                : {
                      loaded: result.loaded,
                      loads: result.loads,
                      orders: result.orders,
                      tickets: result.tickets,
                      type: 'dispatch-aujs-snapshot'
                  }
            await chrome.runtime.sendMessage(message)
        } catch {
            // The extension was reloaded or the worker is restarting; the next tick tries again.
        } finally {
            busy = false
        }
    }

    try {
        const source = `setInterval(() => postMessage(0), ${INTERVAL_MS})`
        const worker = new Worker(URL.createObjectURL(new Blob([source], { type: 'text/javascript' })))
        worker.onmessage = tick
    } catch {
        setInterval(tick, INTERVAL_MS)
    }
    setTimeout(tick, 5000)
})()
