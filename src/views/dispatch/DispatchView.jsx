import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import PageHeader from '../../components/layout/PageHeader'
import useDispatchYard from '../../hooks/dispatch/useDispatchYard'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import {
    aujsState,
    compareTrucks,
    elapsedMs,
    feedState,
    formatClockTime,
    formatDuration,
    formatElapsed,
    isEngineOff,
    isSameDispatchDay,
    lateLoadsByPlant,
    timerState
} from '../../utils/dispatch/DispatchTimerUtility'

const SHOW_PARKED_KEY = 'dispatch.showParked'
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

/** Joined buttons that show or hide trucks parked in the yard with the engine off and no clock. */
function ParkedSwitch({ showParked, onChange }) {
    const option = (value, label) => (
        <button
            type="button"
            aria-pressed={showParked === value}
            onClick={() => onChange(value)}
            className={`h-9 border-0 px-3 text-[13px] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                showParked === value
                    ? 'bg-bg-tertiary font-medium text-text-primary'
                    : 'bg-bg-primary text-text-secondary hover:bg-bg-hover'
            }`}
        >
            {label}
        </button>
    )
    return (
        <div className="inline-flex overflow-hidden rounded-[4px] border border-border-medium divide-x divide-border-medium">
            {option(false, 'Hide parked')}
            {option(true, 'Show parked')}
        </div>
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

function TruckRow({ truck, operatorName, now }) {
    const ms = elapsedMs(truck.timer_started_at, now)
    const state = timerState(ms)
    const signal = noSignalNote(truck, now)
    const engineOff = isEngineOff(truck, now)
    const detail = [
        state === 'parked'
            ? `Parked${engineOff ? ', engine off' : ''}, clock not started`
            : `In since ${formatClockTime(truck.timer_started_at)}${engineOff ? ', engine off' : ''}`,
        signal
    ]
        .filter(Boolean)
        .join('. ')
    return (
        <li className="flex items-center gap-2 px-3 py-1" title={detail}>
            <span className="w-16 shrink-0 truncate font-mono text-[12.5px] font-medium text-text-primary">
                {truck.truck_name}
            </span>
            <span className="min-w-0 flex-1 truncate text-[12px] text-text-secondary">
                {operatorName || 'No operator'}
            </span>
            {signal && <span className="text-[11px] font-medium text-status-warning">No signal</span>}
            {!signal && engineOff && state !== 'parked' && (
                <i className="fas fa-power-off text-[10px] text-text-tertiary" aria-label="Engine off" />
            )}
            <span
                className={`font-heading text-[15px] font-semibold leading-none tabular-nums ${TIMER_TEXT_CLS[state]}`}
                aria-label={state === 'parked' ? 'Clock not started' : `${formatElapsed(ms)} in the yard`}
            >
                {state === 'parked' ? '—' : formatElapsed(ms)}
            </span>
        </li>
    )
}

function BehindList({ late }) {
    return (
        <ul className="m-0 list-none border-t border-status-danger/30 bg-status-danger/10 p-0 py-0.5">
            {late.map((load) => (
                <li
                    key={`${load.order}-${load.load}`}
                    className="flex items-center gap-2 px-3 py-0.5 text-[12px]"
                    title={`${load.customer}, load ${load.load}`}
                >
                    <span className="w-16 shrink-0 font-mono font-medium text-text-primary">#{load.order}</span>
                    <span className="min-w-0 flex-1 truncate text-text-secondary">
                        {load.kind === 'first' ? 'First truck' : `Spacing, load ${load.load}`}
                    </span>
                    <span className="font-semibold tabular-nums text-status-danger">{load.minutesLate} min late</span>
                </li>
            ))}
        </ul>
    )
}

function PlantCard({ plant, trucks, hiddenParked, late, mixerInfo, now }) {
    const over = trucks.filter((t) => timerState(elapsedMs(t.timer_started_at, now)) === 'over').length
    return (
        <section
            className={`mb-2 break-inside-avoid overflow-hidden rounded-card border bg-bg-primary ${
                late.length ? 'border-status-danger' : 'border-border-light'
            }`}
        >
            <header className="flex items-center gap-2 px-3 py-1.5">
                <span className="font-mono text-[12px] text-text-secondary">{plant.plant_code}</span>
                <h2 className="m-0 min-w-0 flex-1 truncate font-heading text-[14px] font-semibold text-text-primary">
                    {plant.plant_name}
                </h2>
                {late.length > 0 && (
                    <span className="rounded-full bg-status-danger px-2 py-0.5 text-[11px] font-semibold text-white">
                        Behind schedule
                    </span>
                )}
                <span className="text-[11.5px] text-text-secondary tabular-nums">
                    {trucks.length}
                    {over ? <span className="text-status-danger">{` · ${over} over`}</span> : null}
                    {hiddenParked ? ` · ${hiddenParked} parked` : ''}
                </span>
            </header>
            {late.length > 0 && <BehindList late={late} />}
            {trucks.length > 0 && (
                <ul className="m-0 list-none border-t border-border-light p-0 py-0.5">
                    {trucks.map((truck) => (
                        <TruckRow
                            key={truck.samsara_id}
                            truck={truck}
                            operatorName={mixerInfo.get(truck.mixer_id)?.operatorName}
                            now={now}
                        />
                    ))}
                </ul>
            )}
        </section>
    )
}

/** A truck Samsara has not heard from in this long shows when it was last heard, since its engine
 *  state may no longer be true. */
const NO_SIGNAL_MS = 10 * 60 * 1000
/** A mixer stopped at one job site this long is listed. */
const JOB_SITE_LIMIT_MS = 60 * 60 * 1000

function noSignalNote(truck, now) {
    if (!truck.location_at || now - new Date(truck.location_at).getTime() < NO_SIGNAL_MS) return null
    return `No signal since ${formatClockTime(truck.location_at)}`
}

function SideList({ title, trucks, empty, children }) {
    return (
        <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-card border border-border-light bg-bg-primary">
            <header className="flex items-center gap-2 border-b border-border-light px-3 py-2">
                <h2 className="m-0 flex-1 font-heading text-[14px] font-semibold text-text-primary">{title}</h2>
                <span className="text-[12px] text-text-secondary tabular-nums">{trucks.length}</span>
            </header>
            {trucks.length === 0 ? (
                <p className="m-0 px-3 py-3 text-sm text-text-secondary">{empty}</p>
            ) : (
                <ul className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-0">{trucks.map(children)}</ul>
            )}
        </section>
    )
}

function SideRow({ truck, operatorName, time, detail, detailTone, aside, asideTone }) {
    return (
        <li className="border-b border-border-light px-3 py-1.5 last:border-b-0">
            <div className="flex items-center gap-2">
                <span className="font-mono text-[12.5px] font-medium text-text-primary">{truck.truck_name}</span>
                <span className="min-w-0 flex-1 truncate text-[12px] text-text-secondary">
                    {operatorName || 'No operator'}
                </span>
                <span className="text-[12px] tabular-nums text-text-primary">{time}</span>
            </div>
            <div className="flex items-center gap-2">
                <span className={`min-w-0 flex-1 truncate text-[12px] ${detailTone}`} title={detail}>
                    {detail}
                </span>
                <span className={`text-[11.5px] tabular-nums ${asideTone}`}>{aside}</span>
            </div>
        </li>
    )
}

/** Trucks that were running in a plant yard today and have since shut off there, newest first;
 *  and mixers stopped at one job site for over an hour, longest first. */
function SideLists({ shutOff, jobSites, plantNames, mixerInfo, now }) {
    return (
        <aside className="flex min-h-0 w-[340px] shrink-0 flex-col gap-2">
            <SideList title="Shut off in yard" trucks={shutOff} empty="No running trucks have shut off in a yard today">
                {(truck) => {
                    const signal = noSignalNote(truck, now)
                    return (
                        <SideRow
                            key={truck.samsara_id}
                            truck={truck}
                            operatorName={mixerInfo.get(truck.mixer_id)?.operatorName}
                            time={formatClockTime(truck.shut_off_at)}
                            detail={signal || plantNames.get(truck.plant_code) || truck.plant_code}
                            detailTone={signal ? 'font-medium text-status-warning' : 'text-text-secondary'}
                            aside={`off ${formatDuration(now - new Date(truck.shut_off_at).getTime())}`}
                            asideTone="text-text-secondary"
                        />
                    )
                }}
            </SideList>
            <SideList
                title="On a job site over 60 minutes"
                trucks={jobSites}
                empty="No mixers have been on one job site for over an hour"
            >
                {(truck) => {
                    const signal = noSignalNote(truck, now)
                    return (
                        <SideRow
                            key={truck.samsara_id}
                            truck={truck}
                            operatorName={mixerInfo.get(truck.mixer_id)?.operatorName}
                            time={`since ${formatClockTime(truck.site_since)}`}
                            detail={signal || truck.site_address}
                            detailTone={signal ? 'font-medium text-status-warning' : 'text-text-secondary'}
                            aside={formatDuration(now - new Date(truck.site_since).getTime())}
                            asideTone="font-medium text-status-danger"
                        />
                    )
                }}
            </SideList>
        </aside>
    )
}

function Count({ label, value, tone }) {
    return (
        <span className="inline-flex items-baseline gap-1.5">
            <span className={`font-heading text-[18px] font-semibold tabular-nums ${tone || 'text-text-primary'}`}>
                {value}
            </span>
            <span className="text-[12px] text-text-secondary">{label}</span>
        </span>
    )
}

/** Trucks in each plant's yard with a clock that starts when a truck rolls in, or when its engine
 *  first turns on there in the morning, turns red at 20 minutes and stops when it leaves; and the
 *  trucks that were running today and have shut off. Sized to fit one screen. */
export default function DispatchView() {
    const { preferences } = usePreferences()
    const { allowedPlantCodes, feed, isLoading, mixerInfo, now, plants, trucks } = useDispatchYard(
        preferences.selectedRegion?.code || ''
    )
    const [fitRef, fitHeight] = useFitToScreen()
    const [showParked, setShowParked] = useState(() => localStorage.getItem(SHOW_PARKED_KEY) === 'true')
    const state = feedState(feed, now)

    const changeShowParked = (value) => {
        setShowParked(value)
        localStorage.setItem(SHOW_PARKED_KEY, String(value))
    }

    const today = useMemo(() => trucks.filter((t) => isSameDispatchDay(t.updated_at, now)), [trucks, now])

    const byPlant = useMemo(() => {
        const groups = new Map()
        for (const truck of today) {
            if (!truck.in_yard) continue
            if (!groups.has(truck.plant_code)) groups.set(truck.plant_code, [])
            groups.get(truck.plant_code).push(truck)
        }
        for (const list of groups.values()) list.sort((a, b) => compareTrucks(a, b, now))
        return groups
    }, [today, now])

    const plantNames = useMemo(() => new Map(plants.map((p) => [p.plant_code, p.plant_name])), [plants])

    const inRegion = useCallback(
        (truck) => {
            if (!allowedPlantCodes) return true
            const code = truck.in_yard ? truck.plant_code : mixerInfo.get(truck.mixer_id)?.assignedPlant
            return allowedPlantCodes.has(String(code || '').toUpperCase())
        },
        [allowedPlantCodes, mixerInfo]
    )

    const shutOff = useMemo(
        () =>
            today
                .filter((t) => t.in_yard && isEngineOff(t, now) && isSameDispatchDay(t.shut_off_at, now) && inRegion(t))
                .sort((a, b) => new Date(b.shut_off_at) - new Date(a.shut_off_at)),
        [today, now, inRegion]
    )

    const jobSites = useMemo(
        () =>
            today
                .filter(
                    (t) =>
                        !t.in_yard &&
                        t.site_since &&
                        isSameDispatchDay(t.site_since, now) &&
                        now - new Date(t.site_since).getTime() >= JOB_SITE_LIMIT_MS &&
                        inRegion(t)
                )
                .sort((a, b) => new Date(a.site_since) - new Date(b.site_since)),
        [today, now, inRegion]
    )

    const lateByPlant = useMemo(() => lateLoadsByPlant(feed, now), [feed, now])
    const aujs = aujsState(feed, now)

    const orderedPlants = useMemo(() => plants.filter((p) => p.plant_code !== 'HQ').sort(byPlantCode), [plants])

    const yardTrucks = orderedPlants.flatMap((p) => byPlant.get(p.plant_code) || [])
    const counts = yardTrucks.reduce(
        (acc, t) => {
            acc[timerState(elapsedMs(t.timer_started_at, now))] += 1
            return acc
        },
        { over: 0, parked: 0, running: 0, warning: 0 }
    )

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
                actions={<ParkedSwitch showParked={showParked} onChange={changeShowParked} />}
            />
            <div className="flex shrink-0 flex-wrap items-baseline gap-x-6 gap-y-1 px-4 pt-3 pb-2 sm:px-6 lg:px-8">
                <Count label="in yard" value={yardTrucks.length} />
                <Count
                    label="over 20 minutes"
                    value={counts.over}
                    tone={counts.over ? 'text-status-danger' : undefined}
                />
                <Count label="parked, clock not started" value={counts.parked} />
                <Count
                    label="plants behind schedule"
                    value={orderedPlants.filter((p) => lateByPlant.has(p.plant_code)).length}
                    tone={lateByPlant.size ? 'text-status-danger' : undefined}
                />
            </div>
            {!isLoading && (
                <div className="flex min-h-0 flex-1 gap-4 px-4 pb-4 sm:px-6 lg:px-8">
                    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
                        {orderedPlants.length === 0 ? (
                            <p className="m-0 text-sm text-text-secondary">No plants in this region.</p>
                        ) : (
                            <div className="columns-[250px] gap-2 animate-fade-in">
                                {orderedPlants.map((plant) => {
                                    const all = byPlant.get(plant.plant_code) || []
                                    const visible = showParked ? all : all.filter((t) => t.timer_started_at)
                                    return (
                                        <PlantCard
                                            key={plant.plant_code}
                                            plant={plant}
                                            trucks={visible}
                                            hiddenParked={all.length - visible.length}
                                            late={lateByPlant.get(plant.plant_code) || []}
                                            mixerInfo={mixerInfo}
                                            now={now}
                                        />
                                    )
                                })}
                            </div>
                        )}
                    </div>
                    <SideLists
                        shutOff={shutOff}
                        jobSites={jobSites}
                        plantNames={plantNames}
                        mixerInfo={mixerInfo}
                        now={now}
                    />
                </div>
            )}
        </div>
    )
}
