/* eslint-disable react/forbid-dom-props */
import React, { useEffect, useMemo, useRef, useState } from 'react'

import { reachableUrl } from '../../services/database/DatabaseFailoverService'
import { formatCentralDate } from '../../utils/plans/PlanUtility'
import { Panel } from '../layout/Panel'

const SHOW_ID = '705426'
/* Only the 10 newest episodes are listed. The feed is newest first, so the first 10 are kept. */
const MAX_EPISODES = 10
const RSS_URL = `https://rss.buzzsprout.com/${SHOW_ID}.rss`
/** Cloudflare blocks some browsers from `audio.buzzsprout.com`, so the audio is fetched through
 *  the `audio-proxy` edge function instead. */
const AUDIO_PROXY_URL = `${import.meta.env.REACT_APP_EDGE_FUNCTIONS_URL}/audio-proxy`
const proxiedAudioUrl = (target) => reachableUrl(`${AUDIO_PROXY_URL}?url=${encodeURIComponent(target)}`)

/** Strip HTML tags + collapse whitespace from a feed description. */
const stripHtml = (raw) =>
    String(raw || '')
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()

/** Short local date for an RFC-2822 / ISO-8601 pubDate. */
const formatDate = (input) => {
    if (!input) return ''
    const d = new Date(input)
    if (Number.isNaN(d.getTime())) return ''
    return formatCentralDate(d)
}

/** Format an iTunes:duration value (seconds or `H:MM:SS` / `M:SS`) into a
 *  compact display string. */
const formatDuration = (input) => {
    if (!input) return ''
    const raw = String(input).trim()
    if (!raw) return ''
    if (raw.includes(':')) return raw.replace(/^00:/, '')
    const total = parseInt(raw, 10)
    if (!Number.isFinite(total) || total <= 0) return ''
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    const s = total % 60
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    return `${m}:${String(s).padStart(2, '0')}`
}

/** Format a number of seconds for the player's elapsed / total readouts. */
const formatPlayerTime = (seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
    const total = Math.floor(seconds)
    const h = Math.floor(total / 3600)
    const m = Math.floor((total % 3600) / 60)
    const s = total % 60
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    return `${m}:${String(s).padStart(2, '0')}`
}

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

/** Date and length of an episode, on one line. */
function EpisodeMeta({ episode }) {
    const duration = formatDuration(episode.duration)
    return (
        <span className="mt-1 block text-xs font-normal tabular-nums text-text-secondary">
            {formatDate(episode.pubDate)}
            {duration && ` · ${duration}`}
        </span>
    )
}

/** Podcast player in the dashboard's side column. It takes the height of the panels beside it and
 *  scrolls its episodes when they need more. Plays episodes in an `<audio>` element with its
 *  own controls, and shows a link to the episode page if the audio fails to load. */
export default function DashboardPodcastPanel() {
    const audioRef = useRef(null)
    const [episodes, setEpisodes] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(null)
    const [selectedKey, setSelectedKey] = useState(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [audioDuration, setAudioDuration] = useState(0)
    const [audioError, setAudioError] = useState(false)

    useEffect(() => {
        let cancelled = false
        const fetchFeed = async () => {
            try {
                const res = await fetch(RSS_URL, { cache: 'no-store' })
                if (!res.ok) throw new Error(`feed responded with ${res.status}`)
                const text = await res.text()
                const parsed = parseFeed(text).slice(0, MAX_EPISODES)
                if (cancelled) return
                setEpisodes(parsed)
                setSelectedKey(parsed[0]?.key ?? null)
                setLoading(false)
            } catch (err) {
                if (cancelled) return
                setError(err?.message || 'Failed to load feed')
                setLoading(false)
            }
        }
        fetchFeed()
        return () => {
            cancelled = true
        }
    }, [])

    const selected = useMemo(() => episodes.find((ep) => ep.key === selectedKey) || null, [episodes, selectedKey])

    /** Reset player state on episode change — the new src will fire fresh
     *  `loadedmetadata` / `error` events. */
    useEffect(() => {
        setIsPlaying(false)
        setCurrentTime(0)
        setAudioDuration(0)
        setAudioError(false)
    }, [selectedKey])

    const togglePlay = () => {
        const el = audioRef.current
        if (!el) return
        if (el.paused) {
            el.play().catch(() => setAudioError(true))
        } else {
            el.pause()
        }
    }

    const seek = (event) => {
        const el = audioRef.current
        if (!el || !audioDuration) return
        const next = Number(event.target.value)
        el.currentTime = next
        setCurrentTime(next)
    }

    const progressPct = audioDuration > 0 ? (currentTime / audioDuration) * 100 : 0

    return (
        <aside className="relative h-full min-h-96 min-w-0" aria-label="SRM podcast player">
            <Panel
                title="SRM Podcast"
                className="absolute inset-0 flex flex-col"
                innerClassName="flex min-h-0 flex-1 flex-col"
                right={
                    episodes.length > 0 && (
                        <span className="text-xs tabular-nums text-text-secondary">{episodes.length} ep</span>
                    )
                }
            >
                {/* Always shown, even while loading or after an error. Play stays disabled until
                    there is audio to play. */}
                <div className="flex shrink-0 flex-col gap-3 border-b border-border-light p-4">
                    <div className="flex items-start gap-3">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-bg-tertiary text-text-secondary">
                            {selected?.artwork ? (
                                <img
                                    src={selected.artwork}
                                    alt=""
                                    width={56}
                                    height={56}
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                />
                            ) : (
                                <i className="fas fa-podcast text-[20px]" aria-hidden="true" />
                            )}
                        </div>
                        <div className="min-w-0 flex-1">
                            <div
                                className="line-clamp-2 text-[13px] font-semibold leading-snug text-text-primary"
                                title={selected?.title}
                            >
                                {loading
                                    ? 'Loading episodes…'
                                    : error
                                      ? 'Couldn’t load feed'
                                      : selected?.title || 'No episodes available'}
                            </div>
                            {selected ? (
                                <EpisodeMeta episode={selected} />
                            ) : (
                                <span className="mt-1 block text-xs text-text-secondary">No episode selected</span>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={togglePlay}
                            disabled={!selected || audioError}
                            className="btn-primary w-9 justify-center px-0"
                            aria-label={isPlaying ? 'Pause' : 'Play'}
                            title={isPlaying ? 'Pause' : 'Play'}
                        >
                            <i className={`fas ${isPlaying ? 'fa-pause' : 'fa-play'} text-[13px]`} aria-hidden="true" />
                        </button>
                        <div className="min-w-0 flex-1">
                            {/* The slider is see-through and lies over the drawn track, which shows its
                                focus ring. */}
                            <div className="relative flex h-5 items-center">
                                <input
                                    type="range"
                                    min={0}
                                    max={audioDuration || 0}
                                    step={1}
                                    value={currentTime}
                                    onChange={seek}
                                    disabled={!selected || !audioDuration || audioError}
                                    aria-label="Seek"
                                    className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                                />
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-tertiary peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-bg-primary">
                                    <div
                                        className="h-full rounded-full bg-accent transition-[width] duration-150 ease-out motion-reduce:transition-none"
                                        style={{ width: `${progressPct}%` }}
                                    />
                                </div>
                            </div>
                            <div className="flex items-center justify-between text-xs tabular-nums text-text-secondary">
                                <span>{formatPlayerTime(currentTime)}</span>
                                <span>{formatPlayerTime(audioDuration)}</span>
                            </div>
                        </div>
                    </div>

                    {audioError && selected?.fallbackUrl && (
                        <div className="text-xs text-text-secondary">
                            Playback blocked.{' '}
                            <a
                                href={selected.fallbackUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-[4px] font-medium text-text-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                            >
                                Open Episode <i className="fas fa-arrow-up-right-from-square" aria-hidden="true" />
                            </a>
                        </div>
                    )}

                    {selected && (
                        <audio
                            ref={audioRef}
                            src={selected.audioUrl}
                            preload="metadata"
                            onPlay={() => setIsPlaying(true)}
                            onPause={() => setIsPlaying(false)}
                            onEnded={() => setIsPlaying(false)}
                            onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
                            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
                            onError={() => setAudioError(true)}
                        />
                    )}
                </div>

                {!loading && !error && episodes.length > 1 && (
                    <div className="shrink-0 border-b border-border-light bg-bg-tertiary px-4 py-2 text-xs font-medium text-text-secondary">
                        Episodes
                    </div>
                )}

                <div className="min-h-0 flex-1 overflow-y-auto">
                    {episodes.map((ep) => {
                        const active = ep.key === selectedKey
                        return (
                            <button
                                type="button"
                                key={ep.key}
                                onClick={() => setSelectedKey(ep.key)}
                                className={`block w-full cursor-pointer border-0 border-b border-solid border-border-light px-4 py-2 text-left text-[13px] leading-snug transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                                    active
                                        ? 'bg-bg-tertiary font-medium text-text-primary'
                                        : 'bg-transparent text-text-primary hover:bg-bg-hover'
                                }`}
                                title={ep.title}
                                aria-pressed={active}
                            >
                                <span className="line-clamp-2">{ep.title}</span>
                                <EpisodeMeta episode={ep} />
                            </button>
                        )
                    })}
                </div>
            </Panel>
        </aside>
    )
}
