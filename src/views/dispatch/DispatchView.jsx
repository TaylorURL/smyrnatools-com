import React, { useEffect, useMemo, useRef, useState } from 'react'

import { BoardSkeleton } from '../../components/dispatch/DispatchBoardStates'
import DispatchColumnHead from '../../components/dispatch/DispatchColumnHead'
import DispatchPlantStatus from '../../components/dispatch/DispatchPlantStatus'
import DispatchRotationCell from '../../components/dispatch/DispatchRotationCell'
import { BoardSwitch, SettingsMenu } from '../../components/dispatch/DispatchSettingsMenu'
import DispatchYardChip from '../../components/dispatch/DispatchYardChip'
import PageHeader from '../../components/layout/PageHeader'
import TabFadeIn from '../../components/layout/TabFadeIn'
import useDispatchScores from '../../hooks/dispatch/useDispatchScores'
import useDispatchYard from '../../hooks/dispatch/useDispatchYard'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import {
    aujsState,
    compareTrucks,
    elapsedMs,
    formatClockTime,
    hasSignal,
    isEngineOff,
    isOnYardClock,
    isPlantComplete,
    isReplaced,
    isSameDispatchDay,
    lateLoadsByPlant,
    rotationStage,
    timerState,
    yardsLeftByPlant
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

/** A list kept to one line: its first row, with a More button at the end of that row that opens the
 *  rest, and Show Less at the end of the last row to close them. */
function InlineMoreList({ items, itemKey, itemTitle, renderItem }) {
    const [open, setOpen] = useState(false)
    const shown = open ? items : items.slice(0, 1)
    return shown.map((item, index) => (
        <div key={itemKey(item)} className="flex items-baseline gap-2 text-[12.5px]" title={itemTitle(item)}>
            {renderItem(item)}
            {items.length > 1 && index === shown.length - 1 && (
                <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                    className="ml-1 cursor-pointer whitespace-nowrap border-0 bg-transparent p-0 text-[12px] font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                    {open ? 'Show Less' : `${items.length - 1} More`}
                </button>
            )}
        </div>
    ))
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

/** A mixer stopped at one job site this long is listed under its plant. */
const JOB_SITE_LIMIT_MS = 60 * 60 * 1000

/** "47m" or "1h 05m". */
function shortDuration(ms) {
    const minutes = Math.max(0, Math.round(ms / 60000))
    if (minutes < 60) return `${minutes}m`
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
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

function PlantRow({ plant, yard, sites, late, rotation, yardsLeft, aujsLive, complete, mixerInfo, now }) {
    const chips = [...yard.clocks.map((t) => [t, 'clock']), ...yard.parkedShown.map((t) => [t, 'parked'])]
    const counts = [`${yard.clocks.length} in yard`, `${yard.parked.length} parked`].filter(Boolean).join(' · ')
    return (
        <tr
            className={`border-b border-border-light transition-colors duration-300 ease-out animate-fade-in motion-reduce:animate-none last:border-b-0 ${complete ? 'bg-bg-secondary' : ''}`}
        >
            <td
                className={`w-px whitespace-nowrap py-1 pl-4 pr-3 align-top ${late.length ? 'shadow-[inset_3px_0_0_var(--status-danger)]' : ''}`}
            >
                <div className="flex items-baseline gap-2">
                    <span className="font-mono text-[11.5px] text-text-tertiary">{plant.plant_code}</span>
                    <span className="font-heading text-[14.5px] font-semibold text-text-primary">
                        {plant.plant_name}
                    </span>
                </div>
                <div className="text-[12px] text-text-tertiary">{counts}</div>
            </td>
            <td className="w-px whitespace-nowrap px-3 py-1 align-top">
                <DispatchRotationCell rotation={rotation} />
            </td>
            <td className="px-3 py-1 align-top">
                {chips.length ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                        {chips.map(([truck, kind]) => (
                            <DispatchYardChip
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
            <td className="w-px whitespace-nowrap px-3 py-1 align-top">
                <span
                    key={yard.shut.length}
                    className={`font-heading text-[18px] font-semibold tabular-nums animate-fade-in-fast motion-reduce:animate-none ${yard.shut.length ? 'text-text-primary' : 'text-text-tertiary'}`}
                >
                    {yard.shut.length}
                </span>
            </td>
            <td className="w-px whitespace-nowrap px-3 py-1 align-top">
                {sites.length ? (
                    <InlineMoreList
                        items={sites}
                        itemKey={(truck) => truck.samsara_id}
                        itemTitle={(truck) =>
                            `${mixerInfo.get(truck.mixer_id)?.operatorName || 'No operator'}, ${truck.site_address || 'job site'}, since ${formatClockTime(truck.site_since)}`
                        }
                        renderItem={(truck) => (
                            <>
                                <span className="w-[52px] shrink-0 font-mono text-text-primary">
                                    {truck.truck_name}
                                </span>
                                <span className="flex-1 text-text-secondary">
                                    {String(truck.site_address || 'Job site').split(',')[0]}
                                </span>
                                <span className="font-medium tabular-nums text-status-danger">
                                    {shortDuration(now - new Date(truck.site_since).getTime())}
                                </span>
                            </>
                        )}
                    />
                ) : (
                    <span className="text-[12.5px] text-text-tertiary">None</span>
                )}
            </td>
            <td className="w-px whitespace-nowrap px-3 py-1 align-top">
                <DispatchPlantStatus running={!!rotation?.trucks.length} yardsLeft={yardsLeft}>
                    {!aujsLive ? (
                        <span className="text-[12.5px] text-text-tertiary">No Schedule</span>
                    ) : complete ? (
                        <span className="text-[12.5px] font-medium text-text-secondary">Complete for the Day</span>
                    ) : late.length ? (
                        <LateJobs late={late} />
                    ) : (
                        <span className="text-[12px] font-medium text-status-active">On Schedule</span>
                    )}
                </DispatchPlantStatus>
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
    const { feed, isLoading, mixerInfo, now, plants, startUps, trucks } = useDispatchYard(
        preferences.selectedRegion?.code || ''
    )
    const [fitRef, fitHeight] = useFitToScreen()
    const [showParked, setShowParked] = useState(() => localStorage.getItem(SHOW_PARKED_KEY) === 'true')
    const [showComplete, setShowComplete] = useState(() => localStorage.getItem(SHOW_COMPLETE_KEY) === 'true')
    const changeShowComplete = (value) => {
        setShowComplete(value)
        localStorage.setItem(SHOW_COMPLETE_KEY, String(value))
    }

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
            if (isEngineOff(truck, now) && isSameDispatchDay(truck.shut_off_at, now)) {
                if (!isReplaced(truck, startUps)) g.shut.push(truck)
            } else if (isOnYardClock(truck, now)) g.clocks.push(truck)
            else g.parked.push(truck)
        }
        for (const g of groups.values()) {
            g.clocks.sort((a, b) => compareTrucks(a, b, now))
            g.shut.sort((a, b) => new Date(a.shut_off_at) - new Date(b.shut_off_at))
            g.parked.sort((a, b) => String(a.truck_name).localeCompare(String(b.truck_name)))
        }
        return groups
    }, [today, now, startUps])

    const rotationByPlant = useMemo(() => {
        const groups = new Map()
        for (const truck of trucks) {
            const stage = rotationStage(truck, now)
            if (!stage) continue
            const plant = truck.in_yard
                ? truck.plant_code
                : truck.last_plant_code || mixerInfo.get(truck.mixer_id)?.assignedPlant
            const code = String(plant || '').toUpperCase()
            if (!code) continue
            if (!groups.has(code)) groups.set(code, { loading: 0, road: 0, site: 0, trucks: [] })
            const g = groups.get(code)
            g[stage] += 1
            g.trucks.push({ stage, truck })
        }
        return groups
    }, [trucks, now, mixerInfo])

    const sitesByPlant = useMemo(() => {
        const groups = new Map()
        for (const truck of today) {
            if (truck.in_yard || !truck.site_since || !isSameDispatchDay(truck.site_since, now)) continue
            if (now - new Date(truck.site_since).getTime() < JOB_SITE_LIMIT_MS) continue
            // A truck Samsara has lost, or that has been shut off, is not working the job.
            if (!hasSignal(truck, now) || isEngineOff(truck, now)) continue
            const code = String(
                truck.last_plant_code || mixerInfo.get(truck.mixer_id)?.assignedPlant || ''
            ).toUpperCase()
            if (!code) continue
            if (!groups.has(code)) groups.set(code, [])
            groups.get(code).push(truck)
        }
        for (const list of groups.values()) list.sort((a, b) => new Date(a.site_since) - new Date(b.site_since))
        return groups
    }, [today, now, mixerInfo])

    const lateByPlant = useMemo(() => lateLoadsByPlant(feed, now), [feed, now])
    const yardsLeft = useMemo(() => yardsLeftByPlant(feed, now), [feed, now])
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
    const rotationTotal = boardPlants.reduce(
        (n, p) => n + (rotationByPlant.get(String(p.plant_code).toUpperCase())?.trucks.length || 0),
        0
    )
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
                title="Dispatch"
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
            ) : (
                <TabFadeIn animationKey="live" className="flex min-h-0 flex-1 flex-col">
                    <div className="flex shrink-0 flex-wrap items-baseline gap-x-7 gap-y-1 px-4 pb-3 pt-3 sm:px-6 lg:px-8">
                        <Count label="Trucks in Rotation" value={rotationTotal} />
                        <Count label="Plants Behind Schedule" value={behind} tone={danger(behind)} />
                        <Count label="Over 20 Minutes in Yard" value={over} tone={danger(over)} />
                        <Count label="Shut Off in Yard" value={shutCount} />
                        <Count label="Delayed Operators" value={siteCount} tone={danger(siteCount)} />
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
                                                <DispatchColumnHead
                                                    className={`${head} w-px whitespace-nowrap pl-4`}
                                                    label="Plant"
                                                    note="The plant, with how many of its trucks are in the yard and how many are parked."
                                                />
                                                <DispatchColumnHead
                                                    className={`${head} w-px whitespace-nowrap`}
                                                    label="Trucks in Rotation"
                                                    note="Trucks loading in the yard, on the road or at a job site right now."
                                                />
                                                <DispatchColumnHead
                                                    className={head}
                                                    label="In Yard (Longest First)"
                                                    note="Running trucks in the yard, each on a clock that turns red at 20 minutes."
                                                />
                                                <DispatchColumnHead
                                                    className={`${head} w-px whitespace-nowrap`}
                                                    label="Shut Off in Yard"
                                                    note="Trucks shut off in the yard today that no other truck there replaced within 30 minutes."
                                                />
                                                <DispatchColumnHead
                                                    className={`${head} w-px whitespace-nowrap`}
                                                    label="Delayed Operators"
                                                    note="Running trucks that have stayed at one job site for more than an hour."
                                                />
                                                <DispatchColumnHead
                                                    className={`${head} w-px whitespace-nowrap`}
                                                    label="Status"
                                                    note="Whether the plant has trucks working, the yards it still has to load and where it stands on the AUJS schedule."
                                                />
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
                                                        yardsLeft={
                                                            aujs === 'live' &&
                                                            !Number.isNaN(yardsLeft.get(plant.plant_code))
                                                                ? yardsLeft.get(plant.plant_code) || 0
                                                                : null
                                                        }
                                                        rotation={rotationByPlant.get(
                                                            String(plant.plant_code).toUpperCase()
                                                        )}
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
