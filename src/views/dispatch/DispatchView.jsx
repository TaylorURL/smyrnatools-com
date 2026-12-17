import React, { useEffect, useMemo, useRef } from 'react'

import PageHeader from '../../components/layout/PageHeader'
import { Panel, Stat, StatGroup } from '../../components/layout/Panel'
import useDispatchYard from '../../hooks/dispatch/useDispatchYard'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import {
    compareTrucks,
    feedState,
    formatClockTime,
    formatRemaining,
    isSameDispatchDay,
    remainingMs,
    timerState,
    YARD_LIMIT_MS
} from '../../utils/dispatch/DispatchTimerUtility'
import { samsaraBridgeBookmark } from '../../utils/dispatch/SamsaraBridgeUtility'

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

function TruckRow({ truck, now }) {
    const ms = remainingMs(truck.timer_started_at, now)
    const state = timerState(ms)
    const elapsedShare = ms === null ? 0 : Math.min(1, Math.max(0, 1 - ms / YARD_LIMIT_MS))
    return (
        <li className="flex flex-col gap-2 border-b border-border-light px-4 py-2 last:border-b-0">
            <div className="flex items-center gap-4">
                <span className="w-24 shrink-0 font-mono text-[13px] font-medium text-text-primary">
                    {truck.truck_name}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12px] text-text-secondary">
                    {state === 'parked'
                        ? 'Parked, engine off'
                        : `In yard since ${formatClockTime(truck.timer_started_at)}${truck.engine_on ? '' : ', engine off'}`}
                </span>
                <span
                    className={`font-heading text-[20px] font-semibold leading-none tabular-nums ${TIMER_TEXT_CLS[state]}`}
                    aria-label={
                        state === 'parked'
                            ? 'Clock not started'
                            : state === 'over'
                              ? `${formatRemaining(ms)} over 20 minutes`
                              : `${formatRemaining(ms)} left`
                    }
                >
                    {state === 'parked' ? '20:00' : formatRemaining(ms)}
                </span>
            </div>
            {state !== 'parked' && (
                <div className="h-1 w-full overflow-hidden rounded-full bg-bg-tertiary">
                    <div
                        className={`h-full rounded-full transition-[width] duration-300 ease-out ${BAR_CLS[state]}`}
                        // eslint-disable-next-line react/forbid-dom-props
                        style={{ width: `${elapsedShare * 100}%` }}
                    />
                </div>
            )}
        </li>
    )
}

function PlantPanel({ plant, trucks, now }) {
    const over = trucks.filter((t) => timerState(remainingMs(t.timer_started_at, now)) === 'over').length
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
                    {trucks.length} in yard{over ? `, ${over} over` : ''}
                </span>
            }
            innerClassName=""
        >
            {trucks.length === 0 ? (
                <p className="m-0 px-4 py-3 text-sm text-text-secondary">No trucks in yard</p>
            ) : (
                <ul className="m-0 list-none p-0">
                    {trucks.map((truck) => (
                        <TruckRow key={truck.samsara_id} truck={truck} now={now} />
                    ))}
                </ul>
            )}
        </Panel>
    )
}

/** Trucks in each plant's yard with a 20-minute clock that starts when a truck rolls in, or when
 *  its engine first turns on there in the morning, and stops when it leaves. */
export default function DispatchView() {
    const { preferences } = usePreferences()
    const { feed, isLoading, now, plants, trucks } = useDispatchYard(preferences.selectedRegion?.code || '')
    const state = feedState(feed, now)

    const byPlant = useMemo(() => {
        const groups = new Map()
        for (const truck of trucks) {
            if (!isSameDispatchDay(truck.updated_at, now)) continue
            if (!groups.has(truck.plant_code)) groups.set(truck.plant_code, [])
            groups.get(truck.plant_code).push(truck)
        }
        for (const list of groups.values()) list.sort((a, b) => compareTrucks(a, b, now))
        return groups
    }, [trucks, now])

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

    const visibleTrucks = orderedPlants.flatMap((p) => byPlant.get(p.plant_code) || [])
    const counts = visibleTrucks.reduce(
        (acc, t) => {
            acc[timerState(remainingMs(t.timer_started_at, now))] += 1
            return acc
        },
        { over: 0, parked: 0, running: 0, warning: 0 }
    )

    return (
        <div className="flex min-h-full flex-col bg-bg-secondary">
            <PageHeader
                title="Dispatch and Realtime"
                actions={<BridgeBookmarkLink />}
                meta={
                    <span className="inline-flex items-center gap-2">
                        <StatusDot state={state} />
                        {feedMeta(state, feed)}
                    </span>
                }
            />
            <div className="flex flex-col gap-4 px-4 py-6 sm:px-6 lg:px-8">
                <StatGroup columns={4}>
                    <Stat label="In yard" value={visibleTrucks.length} />
                    <Stat
                        label="Over 20 minutes"
                        value={counts.over}
                        valueColor={counts.over ? 'var(--status-danger)' : undefined}
                    />
                    <Stat label="Under 5 minutes left" value={counts.warning} />
                    <Stat label="Parked, clock not started" value={counts.parked} />
                </StatGroup>
                {isLoading ? null : orderedPlants.length === 0 ? (
                    <p className="m-0 text-sm text-text-secondary">No plants in this region.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 2xl:grid-cols-3 animate-fade-in">
                        {orderedPlants.map((plant) => (
                            <PlantPanel
                                key={plant.plant_code}
                                plant={plant}
                                trucks={byPlant.get(plant.plant_code) || []}
                                now={now}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
