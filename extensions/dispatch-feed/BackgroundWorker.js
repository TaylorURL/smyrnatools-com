// Keeps the dispatch feed running in the dispatch desk's Chrome with nobody touching it. At every
// hour it keeps the Samsara fleet list and the Smyrna Tools Dispatch page open as pinned tabs, and in
// plant hours AUJS Load Scheduling as well, reopening any that closes and keeping Chrome from putting
// them to sleep. After Chrome restarts it takes back the pinned tabs Chrome restored, and it closes
// any second pinned copy of the same page. It tells the Samsara and AUJS tabs when to read and
// carries each snapshot to the Smyrna Tools tab, which posts it to dispatch-service under that tab's
// session. It holds no secret.

const SAMSARA_URL = 'https://cloud.samsara.com/o/10007924/fleet/list'
const SAMSARA_PREFIX = 'https://cloud.samsara.com/'
const SMYRNA_URL = 'https://www.smyrnatools.com/?view=dispatch'
const SMYRNA_PREFIX = 'https://www.smyrnatools.com/'
const AUJS_URL = 'http://srm-c03.aujs.local:8181/load-scheduling'
/** Either AUJS server will do; a tab on server 2 is left there. */
const AUJS_PATTERN = /^http:\/\/srm-c0[23]\.aujs\.local:8181\//
const AUJS_PAGE_PATTERN = /^http:\/\/srm-c0[23]\.aujs\.local:8181\/load-scheduling/
const CHECK_ALARM = 'dispatch-feed-check'

/** Every day, 6 AM to 5 PM plant time. */
function isOperatingHours(date) {
    const parts = new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        hourCycle: 'h23',
        minute: '2-digit',
        timeZone: 'America/Chicago'
    }).formatToParts(date)
    const get = (type) => parts.find((p) => p.type === type).value
    const minutes = Number(get('hour')) * 60 + Number(get('minute'))
    return minutes >= 360 && minutes < 1020
}

/** Tab ids last only until Chrome restarts, and so does session storage. */
async function storedTabId(key) {
    return (await chrome.storage.session.get(key))[key]
}

function matches(tab, address) {
    const at = tab.pendingUrl || tab.url || ''
    return address instanceof RegExp ? address.test(at) : at.startsWith(address)
}

/** Keeps one pinned tab for `key`: the one already in use, sent back to `url` if it has wandered off
 *  the site; else a pinned tab Chrome kept through a restart or an update, loaded again so this
 *  version's scripts run in it; else a new one. Other pinned tabs on the same page are closed. */
async function ensureTab(key, url, site, page = url) {
    const id = await storedTabId(key)
    let tab = id ? await chrome.tabs.get(id).catch(() => null) : null
    const copies = (await chrome.tabs.query({ pinned: true })).filter((t) => t.id !== id && matches(t, page))
    if (!tab) {
        const kept = copies.shift()
        tab = kept
            ? await chrome.tabs.update(kept.id, { url })
            : await chrome.tabs.create({ active: false, pinned: true, url })
        await chrome.storage.session.set({ [key]: tab.id })
    } else if (!matches(tab, site)) {
        tab = await chrome.tabs.update(tab.id, { url })
    } else if (tab.discarded) {
        await chrome.tabs.reload(tab.id)
    }
    if (copies.length) await chrome.tabs.remove(copies.map((t) => t.id))
    if (tab.autoDiscardable !== false) await chrome.tabs.update(tab.id, { autoDiscardable: false })
    return tab.id
}

let checking = null

function check() {
    if (!checking) {
        checking = (async () => {
            await ensureTab('samsaraTabId', SAMSARA_URL, SAMSARA_PREFIX)
            if (isOperatingHours(new Date())) await ensureTab('aujsTabId', AUJS_URL, AUJS_PATTERN, AUJS_PAGE_PATTERN)
            await ensureTab('smyrnaTabId', SMYRNA_URL, SMYRNA_PREFIX)
        })()
            .catch(() => {})
            .finally(() => {
                checking = null
            })
    }
    return checking
}

function start() {
    chrome.alarms.create(CHECK_ALARM, { periodInMinutes: 1 })
    check()
}

chrome.runtime.onInstalled.addListener(start)
chrome.runtime.onStartup.addListener(start)
chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === CHECK_ALARM) check()
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message?.type === 'dispatch-feed-should-read') {
        storedTabId('samsaraTabId').then((id) => sendResponse({ read: sender.tab?.id === id }))
        return true
    }
    if (message?.type === 'dispatch-aujs-should-read') {
        storedTabId('aujsTabId').then((id) =>
            sendResponse({ read: isOperatingHours(new Date()) && sender.tab?.id === id })
        )
        return true
    }
    if (message?.type === 'dispatch-feed-snapshot' || message?.type === 'dispatch-aujs-snapshot') {
        storedTabId('smyrnaTabId')
            .then((id) => (id ? chrome.tabs.sendMessage(id, message) : { ok: false }))
            .then((ack) => sendResponse(ack || { ok: false }))
            .catch(() => sendResponse({ ok: false }))
        return true
    }
    return false
})
