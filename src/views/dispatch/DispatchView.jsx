import React, { useEffect, useMemo, useRef, useState } from 'react'

import PageHeader from '../../components/layout/PageHeader'
import useDispatchYard from '../../hooks/dispatch/useDispatchYard'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import {
    compareTrucks,
    elapsedMs,
    feedState,
    formatClockTime,
    formatDuration,
    formatElapsed,
    isSameDispatchDay,
    timerState
} from '../../utils/dispatch/DispatchTimerUtility'
import { samsaraBridgeBookmark } from '../../utils/dispatch/SamsaraBridgeUtility'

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
            return 'Samsara is signed out on the dispatch desk. Sign in there and click the Dispatch Feed bookmark.'
        case 'error':
            return `Samsara feed error${feed?.detail ? `: ${feed.detail}` : ''}`
        case 'stopped':
            return since
                ? `Feed stopped at ${since}. Open Samsara on the dispatch desk and click the Dispatch Feed bookmark.`
                : 'Feed not started. Open Samsara on the dispatch desk and click the Dispatch Feed bookmark.'
        default:
            return `Closed. ${HOURS_TEXT}`
    }
}

/** The Dispatch Feed bookmark: dragged to the bookmarks bar on the dispatch desk, then clicked on
 *  the Samsara map. React refuses a javascript: href, so the ref sets it. */
function BridgeBookmarkLink() {
    const ref = useRef(null)
    useEffect(() => {
        ref.current?.setAttribute('href', samsaraBridgeBookmark())
    }, [])
    return (
        <a
            ref={ref}
            onClick={(e) => e.preventDefault()}
            title="Drag to the bookmarks bar, then click it on the Samsara map"
            className="btn-secondary inline-flex items-center gap-2 no-underline cursor-grab"
        >
            <i className="fas fa-bookmark text-[12px]" aria-hidden="true" />
            Dispatch Feed
        </a>
    )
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
    const detail =
        state === 'parked'
            ? 'Parked, engine off, clock not started'
            : `In since ${formatClockTime(truck.timer_started_at)}${truck.engine_on ? '' : ', engine off'}`
    return (
        <li className="flex items-center gap-2 px-3 py-1" title={detail}>
            <span className="w-16 shrink-0 truncate font-mono text-[12.5px] font-medium text-text-primary">
                {truck.truck_name}
            </span>
            <span className="min-w-0 flex-1 truncate text-[12px] text-text-secondary">
                {operatorName || 'No operator'}
            </span>
            {!truck.engine_on && state !== 'parked' && (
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

function PlantCard({ plant, trucks, hiddenParked, mixerInfo, now }) {
    const over = trucks.filter((t) => timerState(elapsedMs(t.timer_started_at, now)) === 'over').length
    return (
        <section className="mb-2 break-inside-avoid overflow-hidden rounded-card border border-border-light bg-bg-primary">
            <header className="flex items-center gap-2 px-3 py-1.5">
                <span className="font-mono text-[12px] text-text-secondary">{plant.plant_code}</span>
                <h2 className="m-0 min-w-0 flex-1 truncate font-heading text-[14px] font-semibold text-text-primary">
                    {plant.plant_name}
                </h2>
                <span className="text-[11.5px] text-text-secondary tabular-nums">
                    {trucks.length}
                    {over ? <span className="text-status-danger">{` · ${over} over`}</span> : null}
                    {hiddenParked ? ` · ${hiddenParked} parked` : ''}
                </span>
            </header>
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

/** Trucks that were running today and have since shut off, in a yard or anywhere else, newest
 *  first. */
function ShutOffList({ trucks, plantNames, mixerInfo, now }) {
    return (
        <aside className="flex min-h-0 w-[340px] shrink-0 flex-col overflow-hidden rounded-card border border-border-light bg-bg-primary">
            <header className="flex items-center gap-2 border-b border-border-light px-3 py-2">
                <h2 className="m-0 flex-1 font-heading text-[14px] font-semibold text-text-primary">Shut off today</h2>
                <span className="text-[12px] text-text-secondary tabular-nums">{trucks.length}</span>
            </header>
            {trucks.length === 0 ? (
                <p className="m-0 px-3 py-3 text-sm text-text-secondary">No running trucks have shut off today</p>
            ) : (
                <ul className="m-0 min-h-0 flex-1 list-none overflow-y-auto p-0">
                    {trucks.map((truck) => {
                        const where = truck.in_yard
                            ? `In yard at ${plantNames.get(truck.plant_code) || truck.plant_code}`
                            : truck.location_label || 'Away from the plants'
                        return (
                            <li
                                key={truck.samsara_id}
                                className="border-b border-border-light px-3 py-1.5 last:border-b-0"
                            >
                                <div className="flex items-center gap-2">
                                    <span className="font-mono text-[12.5px] font-medium text-text-primary">
                                        {truck.truck_name}
                                    </span>
                                    <span className="min-w-0 flex-1 truncate text-[12px] text-text-secondary">
                                        {mixerInfo.get(truck.mixer_id)?.operatorName || 'No operator'}
                                    </span>
                                    <span className="text-[12px] tabular-nums text-text-primary">
                                        {formatClockTime(truck.shut_off_at)}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`min-w-0 flex-1 truncate text-[12px] ${truck.in_yard ? 'text-text-secondary' : 'font-medium text-status-warning'}`}
                                        title={where}
                                    >
                                        {where}
                                    </span>
                                    <span className="text-[11.5px] tabular-nums text-text-secondary">
                                        off {formatDuration(now - new Date(truck.shut_off_at).getTime())}
                                    </span>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            )}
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

    const shutOff = useMemo(() => {
        const inRegion = (truck) => {
            if (!allowedPlantCodes) return true
            const code = truck.in_yard ? truck.plant_code : mixerInfo.get(truck.mixer_id)?.assignedPlant
            return allowedPlantCodes.has(String(code || '').toUpperCase())
        }
        return today
            .filter((t) => !t.engine_on && isSameDispatchDay(t.shut_off_at, now) && inRegion(t))
            .sort((a, b) => new Date(b.shut_off_at) - new Date(a.shut_off_at))
    }, [today, now, allowedPlantCodes, mixerInfo])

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
                    </span>
                }
                actions={
                    <>
                        <ParkedSwitch showParked={showParked} onChange={changeShowParked} />
                        <BridgeBookmarkLink />
                    </>
                }
            />
            <div className="flex shrink-0 flex-wrap items-baseline gap-x-6 gap-y-1 px-4 pt-3 pb-2 sm:px-6 lg:px-8">
                <Count label="in yard" value={yardTrucks.length} />
                <Count
                    label="over 20 minutes"
                    value={counts.over}
                    tone={counts.over ? 'text-status-danger' : undefined}
                />
                <Count
                    label="shut off today"
                    value={shutOff.length}
                    tone={shutOff.length ? 'text-status-warning' : undefined}
                />
                <Count label="parked, clock not started" value={counts.parked} />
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
                                            mixerInfo={mixerInfo}
                                            now={now}
                                        />
                                    )
                                })}
                            </div>
                        )}
                    </div>
                    <ShutOffList trucks={shutOff} plantNames={plantNames} mixerInfo={mixerInfo} now={now} />
                </div>
            )}
        </div>
    )
}
