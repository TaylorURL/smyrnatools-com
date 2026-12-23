// Runs in Smyrna Tools tabs. Hands each Samsara or AUJS snapshot from the background worker to the
// signed-in page, which posts it to dispatch-service, and returns the page's answer: whether it was
// saved, and which mixers to keep watching wherever they are.

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const source = message?.type === 'dispatch-aujs-snapshot' ? 'aujs' : 'samsara'
    if (message?.type !== 'dispatch-feed-snapshot' && source !== 'aujs') return false
    const id = crypto.randomUUID()
    const timer = setTimeout(() => finish({ ok: false }), 30000)

    function onAck(event) {
        if (event.source !== window || event.origin !== location.origin) return
        const data = event.data
        if (data?.type !== 'smyrna-dispatch-ack' || data.id !== id) return
        finish({ ok: !!data.ok, watch: data.watch })
    }

    function finish(result) {
        clearTimeout(timer)
        window.removeEventListener('message', onAck)
        sendResponse(result)
    }

    window.addEventListener('message', onAck)
    window.postMessage(
        {
            detail: message.detail,
            id,
            loaded: message.loaded,
            loads: message.loads,
            orders: message.orders,
            source,
            status: message.status,
            tickets: message.tickets,
            type: 'smyrna-dispatch-snapshot',
            vehicles: message.vehicles,
            via: 'dispatch-feed-extension'
        },
        location.origin
    )
    return true
})
