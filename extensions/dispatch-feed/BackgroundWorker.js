// Keeps the dispatch feed running in the dispatch desk's Chrome with nobody touching it. During plant
// hours it keeps three pinned tabs open, the Samsara fleet list, AUJS Load Scheduling and the Smyrna
// Tools Dispatch page, reopening any that closes and keeping Chrome from putting them to sleep. It
// tells the Samsara and AUJS tabs when to read and carries each snapshot to the Smyrna Tools tab,
// which posts it to dispatch-service under that tab's session. It holds no secret.

const SAMSARA_URL = 'https://cloud.samsara.com/o/10007924/fleet/list'
const SAMSARA_PREFIX = 'https://cloud.samsara.com/'
const SMYRNA_URL = 'https://www.smyrnatools.com/?view=dispatch'
const SMYRNA_PREFIX = 'https://www.smyrnatools.com/'
const AUJS_URL = 'http://srm-c03.aujs.local:8181/load-scheduling'
/** Either AUJS server will do; a tab on server 2 is left there. */
const AUJS_PATTERN = /^http:\/\/srm-c0[23]\.aujs\.local:8181\//
const CHECK_ALARM = 'dispatch-feed-check'

/** Monday to Friday 7 AM to 5 PM and Saturday 7 AM to noon, plant time. */
function isOperatingHours(date) {
    const parts = new Intl.DateTimeFormat('en-US', {
        hour: '2-digit',
        hourCycle: 'h23',
        minute: '2-digit',
        timeZone: 'America/Chicago',
        weekday: 'short'
    }).formatToParts(date)
    const get = (type) => parts.find((p) => p.type === type).value
    const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
    const minutes = Number(get('hour')) * 60 + Number(get('minute'))
    if (weekday >= 1 && weekday <= 5) return minutes >= 420 && minutes < 1020
    if (weekday === 6) return minutes >= 420 && minutes < 720
    return false
}

async function storedTabId(key) {
    return (await chrome.storage.local.get(key))[key]
}

/** The feed's tab for `key`: the one it opened before if it still exists, sent back to `url` if
 *  it has wandered off the site, or a new pinned tab. */
async function ensureTab(key, url, prefix) {
    const onSite = (address) => (prefix instanceof RegExp ? prefix.test(address) : address.startsWith(prefix))
    const id = await storedTabId(key)
    let tab = id ? await chrome.tabs.get(id).catch(() => null) : null
    if (!tab) {
        tab = await chrome.tabs.create({ active: false, pinned: true, url })
        await chrome.storage.local.set({ [key]: tab.id })
    } else if (!onSite(tab.pendingUrl || tab.url || '')) {
        tab = await chrome.tabs.update(tab.id, { url })
    } else if (tab.discarded) {
        await chrome.tabs.reload(tab.id)
    }
    if (tab.autoDiscardable !== false) await chrome.tabs.update(tab.id, { autoDiscardable: false })
    return tab.id
}

let checking = null

function check() {
    if (!isOperatingHours(new Date())) return Promise.resolve()
    if (!checking) {
        checking = (async () => {
            await ensureTab('samsaraTabId', SAMSARA_URL, SAMSARA_PREFIX)
            await ensureTab('aujsTabId', AUJS_URL, AUJS_PATTERN)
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
        storedTabId('samsaraTabId').then((id) =>
            sendResponse({ read: isOperatingHours(new Date()) && sender.tab?.id === id })
        )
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
