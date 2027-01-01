import { reachableUrl } from '../database/DatabaseFailoverService'

const SHOW_ID = '705426'
const MAX_EPISODES = 10
const RSS_URL = `https://rss.buzzsprout.com/${SHOW_ID}.rss`
/** Cloudflare blocks some browsers from `audio.buzzsprout.com`, so the audio is fetched through
 *  the `audio-proxy` edge function instead. */
const AUDIO_PROXY_URL = `${import.meta.env.REACT_APP_EDGE_FUNCTIONS_URL}/audio-proxy`
const proxiedAudioUrl = (target) => reachableUrl(`${AUDIO_PROXY_URL}?url=${encodeURIComponent(target)}`)

const stripHtml = (raw) =>
    String(raw || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()

/** Turns the feed's `<item>` nodes into the episodes the panel shows, with episode or show
 *  artwork when the feed has it. */
const parseFeed = (xmlText) => {
    const doc = new DOMParser().parseFromString(xmlText, 'text/xml')
    if (doc.querySelector('parsererror')) return []
    const showImage =
        Array.from(doc.querySelectorAll('channel > image > url'))[0]?.textContent?.trim() ||
        Array.from(doc.querySelectorAll('channel > *'))
            .find((n) => n.localName === 'image')
            ?.getAttribute?.('href') ||
        ''
    return Array.from(doc.querySelectorAll('item'))
        .map((item, idx) => {
            const title = item.querySelector('title')?.textContent?.trim() || `Episode ${idx + 1}`
            const enclosureUrl = item.querySelector('enclosure')?.getAttribute('url') || ''
            const link = item.querySelector('link')?.textContent?.trim() || ''
            const pubDate = item.querySelector('pubDate')?.textContent?.trim() || ''
            const duration =
                Array.from(item.children)
                    .find((node) => node.localName === 'duration')
                    ?.textContent?.trim() || ''
            const description = stripHtml(item.querySelector('description')?.textContent || '')
            const episodeImage =
                Array.from(item.children)
                    .find((node) => node.localName === 'image')
                    ?.getAttribute?.('href') || ''
            return {
                artwork: episodeImage || showImage,
                audioUrl: enclosureUrl ? proxiedAudioUrl(enclosureUrl) : '',
                description,
                duration,
                fallbackUrl: link,
                key: enclosureUrl || link || String(idx),
                pubDate,
                title
            }
        })
        .filter((ep) => ep.audioUrl)
}

/** The newest episodes of the show. Throws when the feed can't be read. */
export async function fetchNewestEpisodes() {
    const res = await fetch(RSS_URL, { cache: 'no-store' })
    if (!res.ok) throw new Error(`feed responded with ${res.status}`)
    // The feed is newest first.
    return parseFeed(await res.text()).slice(0, MAX_EPISODES)
}
