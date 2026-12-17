import React, { useEffect, useMemo, useRef, useState } from 'react'

import PageHeader from '../../components/layout/PageHeader'
import { Panel, Stat, StatGroup } from '../../components/layout/Panel'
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
    timerState,
    YARD_LIMIT_MS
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

const BAR_CLS = {
    over: 'bg-status-danger',
    running: 'bg-status-active',
    warning: 'bg-status-warning'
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

function TruckRow({ truck, operatorName, now }) {
    const ms = elapsedMs(truck.timer_started_at, now)
    const state = timerState(ms)
    const share = ms === null ? 0 : Math.min(1, ms / YARD_LIMIT_MS)
    const status =
        state === 'parked'
            ? 'Parked, engine off'
            : `In since ${formatClockTime(truck.timer_started_at)}${truck.engine_on ? '' : ', engine off'}`
    return (
        <li className="flex flex-col gap-2 border-b border-border-light px-4 py-2 last:border-b-0">
            <div className="flex items-center gap-4">
                <div className="flex w-36 shrink-0 flex-col">
                    <span className="font-mono text-[13px] font-medium text-text-primary">{truck.truck_name}</span>
                    <span className="truncate text-[12px] text-text-secondary">{operatorName || 'No operator'}</span>
                </div>
                <span className="min-w-0 flex-1 truncate text-[12px] text-text-secondary">{status}</span>
                <span
                    className={`font-heading text-[20px] font-semibold leading-none tabular-nums ${TIMER_TEXT_CLS[state]}`}
                    aria-label={state === 'parked' ? 'Clock not started' : `${formatElapsed(ms)} in the yard`}
                >
                    {state === 'parked' ? '0:00' : formatElapsed(ms)}
                </span>
            </div>
            {state !== 'parked' && (
                <div className="h-1 w-full overflow-hidden rounded-full bg-bg-tertiary">
                    <div
                        className={`h-full rounded-full transition-[width] duration-300 ease-out ${BAR_CLS[state]}`}
                        // eslint-disable-next-line react/forbid-dom-props
                        style={{ width: `${share * 100}%` }}
                    />
                </div>
            )}
        </li>
    )
}

function PlantPanel({ plant, trucks, hiddenParked, mixerInfo, now }) {
    const over = trucks.filter((t) => timerState(elapsedMs(t.timer_started_at, now)) === 'over').length
    const total = trucks.length + hiddenParked
    return (
        <Panel
            title={
                <span className="flex items-center gap-2">
                    <span className="font-mono text-[13px] text-text-secondary">{plant.plant_code}</span>
                    {plant.plant_name}
                </span>
            }
            right={
                <span className="text-[12px] text-text-secondary tabular-nums">
                    {total} in yard{over ? `, ${over} over 20 min` : ''}
                    {hiddenParked ? `, ${hiddenParked} parked` : ''}
                </span>
            }
            innerClassName=""
        >
            {trucks.length === 0 ? (
                <p className="m-0 px-4 py-3 text-sm text-text-secondary">
                    {hiddenParked ? 'Only parked trucks in yard' : 'No trucks in yard'}
                </p>
            ) : (
                <ul className="m-0 list-none p-0">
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
        </Panel>
    )
}

/** Trucks that were running today and have since shut off, in a yard or anywhere else, newest
 *  first. */
function ShutOffPanel({ trucks, plantNames, mixerInfo, now }) {
    return (
        <Panel
            title="Shut off today"
            right={<span className="text-[12px] text-text-secondary tabular-nums">{trucks.length}</span>}
            innerClassName=""
        >
            {trucks.length === 0 ? (
                <p className="m-0 px-4 py-3 text-sm text-text-secondary">No running trucks have shut off today</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-[13px]">
                        <thead>
                            <tr className="border-b border-border-light text-left text-xs font-medium text-text-secondary">
                                <th className="px-4 py-2 font-medium">Truck</th>
                                <th className="px-4 py-2 font-medium">Operator</th>
                                <th className="px-4 py-2 font-medium">Where</th>
                                <th className="px-4 py-2 font-medium">Shut off</th>
                                <th className="px-4 py-2 text-right font-medium">Off for</th>
                            </tr>
                        </thead>
                        <tbody>
                            {trucks.map((truck) => {
                                const info = mixerInfo.get(truck.mixer_id)
                                const where = truck.in_yard
                                    ? `In yard at ${plantNames.get(truck.plant_code) || truck.plant_code}`
                                    : truck.location_label || 'Away from the plants'
                                return (
                                    <tr key={truck.samsara_id} className="border-b border-border-light last:border-b-0">
                                        <td className="px-4 py-2 font-mono font-medium text-text-primary">
                                            {truck.truck_name}
                                        </td>
                                        <td className="px-4 py-2 text-text-primary">
                                            {info?.operatorName || 'No operator'}
                                        </td>
                                        <td
                                            className={`max-w-[360px] truncate px-4 py-2 ${truck.in_yard ? 'text-text-secondary' : 'text-text-primary font-medium'}`}
                                            title={where}
                                        >
                                            {where}
                                        </td>
                                        <td className="px-4 py-2 tabular-nums text-text-primary">
                                            {formatClockTime(truck.shut_off_at)}
                                        </td>
                                        <td className="px-4 py-2 text-right tabular-nums text-text-primary">
                                            {formatDuration(now - new Date(truck.shut_off_at).getTime())}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </Panel>
    )
}

/** Trucks in each plant's yard with a clock that starts when a truck rolls in, or when its engine
 *  first turns on there in the morning, turns red at 20 minutes and stops when it leaves; and the
 *  trucks that were running today and have shut off. */
export default function DispatchView() {
    const { preferences } = usePreferences()
    const { allowedPlantCodes, feed, isLoading, mixerInfo, now, plants, trucks } = useDispatchYard(
        preferences.selectedRegion?.code || ''
    )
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

    const orderedPlants = useMemo(
        () =>
            plants
                .filter((p) => p.plant_code !== 'HQ')
                .slice()
                .sort((a, b) => {
                    const diff = (byPlant.get(b.plant_code)?.length || 0) - (byPlant.get(a.plant_code)?.length || 0)
                    return (
                        diff || String(a.plant_code).localeCompare(String(b.plant_code), undefined, { numeric: true })
                    )
                }),
        [plants, byPlant]
    )

    const yardTrucks = orderedPlants.flatMap((p) => byPlant.get(p.plant_code) || [])
    const counts = yardTrucks.reduce(
        (acc, t) => {
            acc[timerState(elapsedMs(t.timer_started_at, now))] += 1
            return acc
        },
        { over: 0, parked: 0, running: 0, warning: 0 }
    )

    return (
        <div className="flex min-h-full flex-col bg-bg-secondary">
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
            <div className="flex flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8">
                <StatGroup columns={4}>
                    <Stat label="In yard" value={yardTrucks.length} />
                    <Stat
                        label="Over 20 minutes"
                        value={counts.over}
                        valueColor={counts.over ? 'var(--status-danger)' : undefined}
                    />
                    <Stat
                        label="Shut off today"
                        value={shutOff.length}
                        valueColor={shutOff.length ? 'var(--status-warning)' : undefined}
                    />
                    <Stat label="Parked, clock not started" value={counts.parked} />
                </StatGroup>
                {!isLoading && (
                    <ShutOffPanel trucks={shutOff} plantNames={plantNames} mixerInfo={mixerInfo} now={now} />
                )}
                {isLoading ? null : orderedPlants.length === 0 ? (
                    <p className="m-0 text-sm text-text-secondary">No plants in this region.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 2xl:grid-cols-3 animate-fade-in">
                        {orderedPlants.map((plant) => {
                            const all = byPlant.get(plant.plant_code) || []
                            const visible = showParked ? all : all.filter((t) => t.timer_started_at)
                            return (
                                <PlantPanel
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
        </div>
    )
}
