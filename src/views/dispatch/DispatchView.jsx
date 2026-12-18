import React, { useEffect, useMemo, useRef, useState } from 'react'

import { BoardSkeleton, ClosedNotice } from '../../components/dispatch/DispatchBoardStates'
import { BoardSwitch, SettingsMenu } from '../../components/dispatch/DispatchSettingsMenu'
import PageHeader from '../../components/layout/PageHeader'
import TabFadeIn from '../../components/layout/TabFadeIn'
import useDispatchScores from '../../hooks/dispatch/useDispatchScores'
import useDispatchYard from '../../hooks/dispatch/useDispatchYard'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import {
    aujsState,
    compareTrucks,
    elapsedMs,
    feedState,
    formatClockTime,
    formatElapsed,
    isEngineOff,
    isOnYardClock,
    isPlantComplete,
    isSameDispatchDay,
    lateLoadsByPlant,
    NO_SIGNAL_MS,
    timerState
} from '../../utils/dispatch/DispatchTimerUtility'
import DispatchScoresView, { PeriodSwitch } from './DispatchScoresView'

const SHOW_PARKED_KEY = 'dispatch.showParked'
const SHOW_COMPLETE_KEY = 'dispatch.showComplete'
const TAB_KEY = 'dispatch.tab'
const SCORE_PERIOD_KEY = 'dispatch.scorePeriod'
const TABS = [
    { id: 'live', label: 'Live' },
    { id: 'scores', label: 'Yard Scores' }
]
const HOURS_TEXT = 'Runs Monday to Friday 7 AM to 5 PM and Saturday 7 AM to noon.'

const TIMER_TEXT_CLS = {
    over: 'text-status-danger',
    parked: 'text-text-tertiary',
    running: 'text-text-primary',
    warning: 'text-status-warning'
}

function feedMeta(state, feed) {
    const since = feed?.last_push_at ? formatClockTime(feed.last_push_at) : null
    switch (state) {
        case 'live':
            return `Live from Samsara, last update ${since}`
        case 'signed_out':
            return 'Samsara is signed out on the dispatch desk. Sign in to Samsara in Chrome there.'
        case 'error':
            return `Samsara feed error${feed?.detail ? `: ${feed.detail}` : ''}`
        case 'stopped':
            return since
                ? `Feed stopped at ${since}. Chrome on the dispatch desk needs to be open with the Dispatch Feed extension and signed in to Smyrna Tools.`
                : 'Feed not started. Chrome on the dispatch desk needs to be open with the Dispatch Feed extension and signed in to Smyrna Tools.'
        default:
            return `Closed. ${HOURS_TEXT}`
    }
}

function aujsMeta(state, feed) {
    const since = feed?.aujs_pushed_at ? formatClockTime(feed.aujs_pushed_at) : null
    switch (state) {
        case 'live':
            return `· AUJS schedule, last update ${since}`
        case 'signed_out':
            return '· AUJS is signed out on the dispatch desk. Sign in to AUJS in Chrome there.'
        case 'error':
            return `· AUJS schedule error${feed?.aujs_detail ? `: ${feed.aujs_detail}` : ''}`
        default:
            return since ? `· AUJS schedule stopped at ${since}` : '· AUJS schedule not started'
    }
}

function StatusDot({ state }) {
    const cls =
        state === 'live'
            ? 'bg-status-active shadow-glow animate-pulse-slow motion-reduce:animate-none'
            : state === 'closed'
              ? 'bg-status-spare'
              : 'bg-status-danger'
    return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${cls}`} aria-hidden="true" />
}

/** A plant's trucks shut off in its yard: the one off longest, and a button that opens the rest. */
function ShutOffList({ trucks, mixerInfo, now }) {
    const [open, setOpen] = useState(false)
    const shown = open ? trucks : trucks.slice(0, 1)
    const toggle = (label) => (
        <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="ml-1 cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 text-[12px] font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
            {label}
        </button>
    )
    return (
        <>
            {shown.map((truck, index) => (
                <div
                    key={truck.samsara_id}
                    className="flex items-baseline gap-2 text-[12.5px]"
                    title={`${mixerInfo.get(truck.mixer_id)?.operatorName || 'No operator'}, shut off since ${formatClockTime(truck.shut_off_at)}`}
                >
                    <span className="w-[52px] shrink-0 font-mono text-text-primary">{truck.truck_name}</span>
                    <span className="flex-1 text-text-secondary">{formatClockTime(truck.shut_off_at)}</span>
                    <span className="tabular-nums text-text-secondary">
                        {shortDuration(now - new Date(truck.shut_off_at).getTime())}
                    </span>
                    {trucks.length > 1 &&
                        index === shown.length - 1 &&
                        toggle(open ? 'Show Less' : `${trucks.length - 1} More`)}
                </div>
            ))}
        </>
    )
}

/** Keeps the page exactly as tall as the scrolling area it sits in, so it fits one screen. */
function useFitToScreen() {
    const ref = useRef(null)
    const [height, setHeight] = useState(null)
    useEffect(() => {
        const scroller = ref.current?.closest('main')
        if (!scroller) return undefined
        const update = () => setHeight(scroller.clientHeight)
        update()
        const observer = new ResizeObserver(update)
        observer.observe(scroller)
        return () => observer.disconnect()
    }, [])
    return [ref, height]
}

function byPlantCode(a, b) {
    return String(a.plant_code).localeCompare(String(b.plant_code), undefined, { numeric: true })
}

/** A truck Samsara has not heard from in this long shows when it was last heard, since its engine
 *  state may no longer be true. */
/** A mixer stopped at one job site this long is listed under its plant. */
const JOB_SITE_LIMIT_MS = 60 * 60 * 1000

function noSignalNote(truck, now) {
    if (!truck.location_at || now - new Date(truck.location_at).getTime() < NO_SIGNAL_MS) return null
    return `No signal since ${formatClockTime(truck.location_at)}`
}

/** "Jovanny G." from "Jovanny Galarza". */
function shortName(name) {
    if (!name) return 'No Operator'
    const [first, last] = name.trim().split(/\s+/)
    return last ? `${first} ${last[0]}.` : first
}

/** "47m" or "1h 05m". */
function shortDuration(ms) {
    const minutes = Math.max(0, Math.round(ms / 60000))
    if (minutes < 60) return `${minutes}m`
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

const CHIP_CLS = {
    over: 'border-status-danger/30 bg-status-danger/[0.06]',
    parked: 'border-border-light bg-bg-secondary',
    running: 'border-border-light bg-bg-primary',
    warning: 'border-status-warning/30 bg-status-warning/[0.06]'
}

/** One yard truck: its number, operator and clock. */
function YardChip({ truck, kind, operatorName, now }) {
    const ms = kind === 'clock' ? elapsedMs(truck.timer_started_at, now) : null
    const state = timerState(ms)
    const signal = noSignalNote(truck, now)
    const sub = signal ? 'No Signal' : !truck.engine_on ? 'Engine Off' : shortName(operatorName)
    const title = [
        operatorName || 'No operator',
        kind === 'clock' && `in since ${formatClockTime(truck.timer_started_at)}`,
        kind === 'parked' && 'parked, clock not started',
        signal
    ]
        .filter(Boolean)
        .join(', ')
    return (
        <div
            className={`inline-flex shrink-0 items-center gap-2 rounded-[5px] border px-2 py-[3px] transition-colors duration-300 ease-out animate-pop-in motion-reduce:animate-none motion-reduce:transition-none ${CHIP_CLS[state]}`}
            title={title}
        >
            <div className="leading-tight">
                <div className="flex items-center gap-1.5 font-mono text-[12px] font-medium text-text-primary">
                    {truck.truck_name}
                </div>
                <div
                    className={`whitespace-nowrap text-[11px] ${signal ? 'font-medium text-status-warning' : 'text-text-tertiary'}`}
                >
                    {sub}
                </div>
            </div>
            {kind === 'clock' && (
                <span
                    className={`font-heading text-[15px] font-semibold leading-none tabular-nums ${TIMER_TEXT_CLS[state]}`}
                    aria-label={`${formatElapsed(ms)} in the yard`}
                >
                    {formatElapsed(ms)}
                </span>
            )}
        </div>
    )
}

/** How many of a plant's jobs AUJS has behind, and how far behind the worst one is. */
function LateJobs({ late }) {
    const jobs = new Set(late.map((l) => l.order)).size
    return (
        <div
            className="text-[12.5px] font-semibold text-status-danger"
            title={late.map((l) => `#${l.order} ${l.customer}`).join('\n')}
        >
            {jobs} {jobs === 1 ? 'job' : 'jobs'} behind · {late[0].minutesLate} min
        </div>
    )
}

function PlantRow({ plant, yard, sites, late, aujsLive, complete, mixerInfo, now }) {
    const chips = [...yard.clocks.map((t) => [t, 'clock']), ...yard.parkedShown.map((t) => [t, 'parked'])]
    const counts = [`${yard.clocks.length} in yard`, `${yard.parked.length} parked`].filter(Boolean).join(' · ')
    return (
        <tr
            className={`border-b border-border-light transition-colors duration-300 ease-out animate-fade-in motion-reduce:animate-none last:border-b-0 ${complete ? 'bg-bg-secondary' : ''}`}
        >
            <td
                className={`w-px whitespace-nowrap py-1 pl-4 pr-3 align-middle ${late.length ? 'shadow-[inset_3px_0_0_var(--status-danger)]' : ''}`}
            >
                <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[11.5px] text-text-tertiary">{plant.plant_code}</span>
                    <span className="font-heading text-[14.5px] font-semibold text-text-primary">
                        {plant.plant_name}
                    </span>
                </div>
                <div className="text-[12px] text-text-tertiary">{counts}</div>
            </td>
            <td className="px-3 py-1 align-middle">
                {chips.length ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                        {chips.map(([truck, kind]) => (
                            <YardChip
                                key={truck.samsara_id}
                                truck={truck}
                                kind={kind}
                                operatorName={mixerInfo.get(truck.mixer_id)?.operatorName}
                                now={now}
                            />
                        ))}
                    </div>
                ) : (
                    <span className="text-[12.5px] text-text-tertiary">Yard Clear</span>
                )}
            </td>
            <td className="w-px whitespace-nowrap px-3 py-1 align-middle">
                {yard.shut.length ? (
                    <ShutOffList trucks={yard.shut} mixerInfo={mixerInfo} now={now} />
                ) : (
                    <span className="text-[12.5px] text-text-tertiary">None</span>
                )}
            </td>
            <td className="w-px whitespace-nowrap px-3 py-1 align-middle">
                {sites.length ? (
                    sites.map((truck) => (
                        <div
                            key={truck.samsara_id}
                            className="flex items-baseline gap-2 text-[12.5px]"
                            title={`${mixerInfo.get(truck.mixer_id)?.operatorName || 'No operator'}, ${truck.site_address || 'job site'}, since ${formatClockTime(truck.site_since)}`}
                        >
                            <span className="w-[52px] shrink-0 font-mono text-text-primary">{truck.truck_name}</span>
                            <span className="flex-1 text-text-secondary">
                                {String(truck.site_address || 'Job site').split(',')[0]}
                            </span>
                            <span className="font-medium tabular-nums text-status-danger">
                                {shortDuration(now - new Date(truck.site_since).getTime())}
                            </span>
                        </div>
                    ))
                ) : (
                    <span className="text-[12.5px] text-text-tertiary">None</span>
                )}
            </td>
            <td className="w-px whitespace-nowrap px-3 py-1 align-middle">
                {!aujsLive ? (
                    <span className="text-[12.5px] text-text-tertiary">No Schedule</span>
                ) : complete ? (
                    <span className="text-[12.5px] font-medium text-text-secondary">Complete for the Day</span>
                ) : late.length ? (
                    <LateJobs late={late} />
                ) : (
                    <span className="text-[12px] font-medium text-status-active">On Schedule</span>
                )}
            </td>
        </tr>
    )
}

function Count({ label, value, tone }) {
    return (
        <span className="inline-flex items-baseline gap-1.5">
            <span
                key={value}
                className={`font-heading text-[20px] font-semibold leading-none tabular-nums transition-colors duration-300 animate-fade-in-fast motion-reduce:animate-none ${tone || 'text-text-primary'}`}
            >
                {value}
            </span>
            <span className="text-[12.5px] text-text-secondary">{label}</span>
        </span>
    )
}

/** Every plant on one row: trucks waiting in its yard on a clock that turns red at 20 minutes, trucks
 *  shut off there, its mixers on one job site over an hour, and whether AUJS has it behind
 *  schedule. Sized to fit one screen. */
export default function DispatchView() {
    const { preferences } = usePreferences()
    const { feed, isLoading, isOpen, mixerInfo, now, plants, trucks } = useDispatchYard(
        preferences.selectedRegion?.code || ''
    )
    const [fitRef, fitHeight] = useFitToScreen()
    const [showParked, setShowParked] = useState(() => localStorage.getItem(SHOW_PARKED_KEY) === 'true')
    const [showComplete, setShowComplete] = useState(() => localStorage.getItem(SHOW_COMPLETE_KEY) === 'true')
    const changeShowComplete = (value) => {
        setShowComplete(value)
        localStorage.setItem(SHOW_COMPLETE_KEY, String(value))
    }
    const state = feedState(feed, now)

    const [tab, setTab] = useState(() => (localStorage.getItem(TAB_KEY) === 'scores' ? 'scores' : 'live'))
    const [period, setPeriod] = useState(() => localStorage.getItem(SCORE_PERIOD_KEY) || 'today')
    const changeTab = (value) => {
        setTab(value)
        localStorage.setItem(TAB_KEY, value)
    }
    const changePeriod = (value) => {
        setPeriod(value)
        localStorage.setItem(SCORE_PERIOD_KEY, value)
    }

    const changeShowParked = (value) => {
        setShowParked(value)
        localStorage.setItem(SHOW_PARKED_KEY, String(value))
    }

    const today = useMemo(() => trucks.filter((t) => isSameDispatchDay(t.updated_at, now)), [trucks, now])

    // Only a truck running with a live signal is waiting in the yard. One shut off 15 minutes is listed
    // as shut off; one off for less, or that Samsara has lost, is parked until it is heard running.
    const yardByPlant = useMemo(() => {
        const groups = new Map()
        const group = (code) => {
            if (!groups.has(code)) groups.set(code, { clocks: [], parked: [], shut: [] })
            return groups.get(code)
        }
        for (const truck of today) {
            if (!truck.in_yard) continue
            const g = group(truck.plant_code)
            if (isEngineOff(truck, now) && isSameDispatchDay(truck.shut_off_at, now)) g.shut.push(truck)
            else if (isOnYardClock(truck, now)) g.clocks.push(truck)
            else g.parked.push(truck)
        }
        for (const g of groups.values()) {
            g.clocks.sort((a, b) => compareTrucks(a, b, now))
            g.shut.sort((a, b) => new Date(a.shut_off_at) - new Date(b.shut_off_at))
            g.parked.sort((a, b) => String(a.truck_name).localeCompare(String(b.truck_name)))
        }
        return groups
    }, [today, now])

    const sitesByPlant = useMemo(() => {
        const groups = new Map()
        for (const truck of today) {
            if (truck.in_yard || !truck.site_since || !isSameDispatchDay(truck.site_since, now)) continue
            if (now - new Date(truck.site_since).getTime() < JOB_SITE_LIMIT_MS) continue
            const code = String(mixerInfo.get(truck.mixer_id)?.assignedPlant || '').toUpperCase()
            if (!code) continue
            if (!groups.has(code)) groups.set(code, [])
            groups.get(code).push(truck)
        }
        for (const list of groups.values()) list.sort((a, b) => new Date(a.site_since) - new Date(b.site_since))
        return groups
    }, [today, now, mixerInfo])

    const lateByPlant = useMemo(() => lateLoadsByPlant(feed, now), [feed, now])
    const aujs = aujsState(feed, now)

    const orderedPlants = useMemo(() => plants.filter((p) => p.plant_code !== 'HQ').sort(byPlantCode), [plants])
    const plantCodes = useMemo(() => orderedPlants.map((p) => p.plant_code), [orderedPlants])
    const completeCount = orderedPlants.filter((p) => isPlantComplete(feed, now, p.plant_code)).length
    const boardPlants = showComplete
        ? orderedPlants
        : orderedPlants.filter((p) => !isPlantComplete(feed, now, p.plant_code))
    const { scores, isLoading: scoresLoading } = useDispatchScores(plantCodes, period, feed?.last_push_at)

    const empty = { clocks: [], parked: [], shut: [] }
    const yards = boardPlants.map((p) => yardByPlant.get(p.plant_code) || empty)
    const clocks = yards.flatMap((y) => y.clocks)
    const over = clocks.filter((t) => timerState(elapsedMs(t.timer_started_at, now)) === 'over').length
    const shutCount = yards.reduce((n, y) => n + y.shut.length, 0)
    const parkedCount = yards.reduce((n, y) => n + y.parked.length, 0)
    const siteCount = boardPlants.reduce(
        (n, p) => n + (sitesByPlant.get(String(p.plant_code).toUpperCase())?.length || 0),
        0
    )
    const behind = boardPlants.filter((p) => lateByPlant.has(p.plant_code)).length
    const danger = (n) => (n ? 'text-status-danger' : undefined)
    const head = 'border-b border-border-light px-3 py-2 text-left text-[12px] font-medium text-text-tertiary'

    return (
        <div
            ref={fitRef}
            className="flex flex-col overflow-hidden bg-bg-secondary"
            // eslint-disable-next-line react/forbid-dom-props
            style={fitHeight ? { height: fitHeight } : undefined}
        >
            <PageHeader
                title="Dispatch and Realtime"
                meta={
                    <span className="inline-flex items-center gap-2">
                        <StatusDot state={state} />
                        {feedMeta(state, feed)}
                        {aujs !== 'closed' && (
                            <span className={aujs === 'live' ? 'text-text-secondary' : 'text-status-warning'}>
                                {aujsMeta(aujs, feed)}
                            </span>
                        )}
                    </span>
                }
                actions={
                    tab === 'scores' ? (
                        <PeriodSwitch period={period} onChange={changePeriod} />
                    ) : (
                        <SettingsMenu>
                            <BoardSwitch
                                label="Complete Plants"
                                count={completeCount}
                                checked={showComplete}
                                onChange={changeShowComplete}
                            />
                            <BoardSwitch
                                label="Parked Trucks"
                                count={parkedCount}
                                checked={showParked}
                                onChange={changeShowParked}
                            />
                        </SettingsMenu>
                    )
                }
                tabs={TABS}
                activeTab={tab}
                onTabChange={changeTab}
            />
            {tab === 'scores' ? (
                <TabFadeIn animationKey="scores" className="flex min-h-0 flex-1 flex-col">
                    <DispatchScoresView plants={orderedPlants} scores={scores} isLoading={isLoading || scoresLoading} />
                </TabFadeIn>
            ) : !isOpen ? (
                <TabFadeIn animationKey="closed" className="flex min-h-0 flex-1 flex-col">
                    <ClosedNotice hoursText={HOURS_TEXT} />
                </TabFadeIn>
            ) : (
                <TabFadeIn animationKey="live" className="flex min-h-0 flex-1 flex-col">
                    <div className="flex shrink-0 flex-wrap items-baseline gap-x-7 gap-y-1 px-4 pb-3 pt-3 sm:px-6 lg:px-8">
                        <Count label="Plants Behind Schedule" value={behind} tone={danger(behind)} />
                        <Count label="Over 20 Minutes in Yard" value={over} tone={danger(over)} />
                        <Count label="Shut Off in Yard" value={shutCount} />
                        <Count label="On a Job Site Over an Hour" value={siteCount} tone={danger(siteCount)} />
                        <Count label="Clocks Running" value={clocks.length} />
                        <Count label="Parked" value={parkedCount} />
                        <Count label="Complete for the Day" value={completeCount} />
                    </div>
                    {isLoading ? (
                        <BoardSkeleton />
                    ) : (
                        <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 sm:px-6 lg:px-8">
                            {orderedPlants.length === 0 ? (
                                <p className="m-0 text-sm text-text-secondary">No plants in this region.</p>
                            ) : boardPlants.length === 0 ? (
                                <p className="m-0 text-sm text-text-secondary">Every plant is complete for the day.</p>
                            ) : (
                                <section className="min-h-0 flex-1 overflow-auto rounded-card border border-border-light bg-bg-primary shadow-card animate-fade-in">
                                    <table className="w-full border-collapse">
                                        <thead className="sticky top-0 z-[1] bg-bg-primary">
                                            <tr>
                                                <th scope="col" className={`${head} w-px whitespace-nowrap pl-4`}>
                                                    Plant
                                                </th>
                                                <th scope="col" className={head}>
                                                    In Yard (Longest First)
                                                </th>
                                                <th scope="col" className={`${head} w-px whitespace-nowrap`}>
                                                    Shut Off in Yard
                                                </th>
                                                <th scope="col" className={`${head} w-px whitespace-nowrap`}>
                                                    On a Job Site Over 1 Hour
                                                </th>
                                                <th scope="col" className={`${head} w-px whitespace-nowrap`}>
                                                    AUJS Schedule
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {boardPlants.map((plant, i) => {
                                                const yard = yards[i]
                                                return (
                                                    <PlantRow
                                                        key={plant.plant_code}
                                                        plant={plant}
                                                        yard={{ ...yard, parkedShown: showParked ? yard.parked : [] }}
                                                        sites={
                                                            sitesByPlant.get(String(plant.plant_code).toUpperCase()) ||
                                                            []
                                                        }
                                                        late={lateByPlant.get(plant.plant_code) || []}
                                                        aujsLive={aujs === 'live'}
                                                        complete={isPlantComplete(feed, now, plant.plant_code)}
                                                        mixerInfo={mixerInfo}
                                                        now={now}
                                                    />
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </section>
                            )}
                        </div>
                    )}
                </TabFadeIn>
            )}
        </div>
    )
}
