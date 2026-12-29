import React, { useEffect, useMemo, useRef, useState } from 'react'

import { LoadingRows, NoPlants } from '../../components/dispatch/DispatchBoardStates'
import DispatchColumnHead from '../../components/dispatch/DispatchColumnHead'
import DispatchDelayedTrucks from '../../components/dispatch/DispatchDelayedTrucks'
import DispatchFullScreenButton from '../../components/dispatch/DispatchFullScreenButton'
import DispatchLoadingRateCell from '../../components/dispatch/DispatchLoadingRateCell'
import DispatchPlantName from '../../components/dispatch/DispatchPlantName'
import DispatchPlantStatus from '../../components/dispatch/DispatchPlantStatus'
import DispatchRotationCell from '../../components/dispatch/DispatchRotationCell'
import { BoardNumber, BoardSwitch, SettingsHeading, SettingsMenu } from '../../components/dispatch/DispatchSettingsMenu'
import DispatchStageLegend from '../../components/dispatch/DispatchStageLegend'
import DispatchYardChips from '../../components/dispatch/DispatchYardChips'
import PageHeader from '../../components/layout/PageHeader'
import TabFadeIn from '../../components/layout/TabFadeIn'
import useDispatchFullScreen from '../../hooks/dispatch/useDispatchFullScreen'
import useDispatchYard from '../../hooks/dispatch/useDispatchYard'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import {
    aujsState,
    compareTrucks,
    elapsedMs,
    isOnRoadEmpty,
    isOnYardClock,
    isSameDispatchDay,
    isShutDownForDay,
    isTruckActive,
    lastTickets,
    lateLoadsByPlant,
    loadingRate,
    queueLoading,
    rotationStage,
    timerState,
    YARD_LIMIT_MS,
    yardsByPlant
} from '../../utils/dispatch/DispatchTimerUtility'
import APIUtility from '../../utils/network/APIUtility'
import DispatchStatisticsView from '../statistics/DispatchStatisticsView'

const COLUMNS = ['Trucks in Rotation', 'In Yard', 'Delayed Operators', 'Status', 'Loaded per Hour']
const SHOW_PARKED_KEY = 'dispatch.showParked'
/** The yard score's limit until the feed row, which holds the one everybody shares, has been read: the same as
 *  the Live tab's. */
const DEFAULT_SCORE_MINUTES = YARD_LIMIT_MS / 60000
const TAB_KEY = 'dispatch.tab'
const TABS = [
    { id: 'live', label: 'Live' },
    { id: 'statistics', label: 'Statistics' }
]

/** Scrolling areas narrower than this leave the board's card under the 860px where index.css stacks
 *  its plants: 860 plus the page's gutters and the card's border. */
const STACKED_BELOW = 910

/** Keeps the page exactly as tall as the scrolling area it sits in, so the table fits one screen and
 *  scrolls inside its card. Stacked plants are too tall for that, so there the height is null and the
 *  page scrolls. */
function useFitToScreen() {
    const ref = useRef(null)
    const [height, setHeight] = useState(null)
    useEffect(() => {
        const scroller = ref.current?.closest('main')
        if (!scroller) return undefined
        const update = () => setHeight(scroller.clientWidth < STACKED_BELOW ? null : scroller.clientHeight)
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

/** Saves the yard score's limit for everybody. The new value comes back to every open page on the feed row. */
async function saveScoreMinutes(minutes) {
    try {
        const { res } = await APIUtility.post('/dispatch-service/settings', { minutes, source: 'settings' })
        return !!res?.ok
    } catch {
        return false
    }
}

/** How many of a plant's jobs AUJS has behind, and how far behind the worst one is. */
function LateJobs({ late }) {
    const jobs = new Set(late.map((l) => l.order)).size
    return (
        <div
            className="text-[12px] font-semibold text-status-danger"
            title={late.map((l) => `#${l.order} ${l.customer}`).join('\n')}
        >
            {jobs} {jobs === 1 ? 'job' : 'jobs'} behind · {late[0].minutesLate} min
        </div>
    )
}

/** A gray film over the whole row of a plant that is done for the day. It lets clicks and hovers through. It
 *  sits in a cell but fills the row, the nearest positioned box: drawn on the row itself it adds a column. */
function ShutDownFilm({ shown }) {
    return (
        <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-text-tertiary/20 transition-opacity duration-300 ease-out motion-reduce:transition-none ${shown ? 'opacity-100' : 'opacity-0'}`}
        />
    )
}

/** Puts every flashing row on the same beat, whenever each one started. */
function flashTogether(film) {
    for (const animation of film?.getAnimations?.() || []) animation.startTime = 0
}

/** A slight red flash over the whole row of a plant that is behind while trucks sit idle in its yard. It fills
 *  the row the way ShutDownFilm does, and holds a steady tint for anyone who has motion turned down. */
function IdleWhileBehindFilm() {
    return (
        <span
            ref={flashTogether}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-status-danger/15 animate-row-flash motion-reduce:animate-none motion-reduce:opacity-60"
        />
    )
}

function PlantRow({ plant, shutDown, yard, sites, late, rotation, rate, yards, aujsLive, mixerInfo, now, showAll }) {
    const ordered = yards?.[plant.plant_code]
    const noOrders = aujsLive && !!yards && !ordered
    const complete = aujsLive && !!ordered && ordered.remaining <= 0
    const stages = new Map(rotation?.trucks.map(({ truck, stage }) => [truck.samsara_id, stage]))
    const chips = [...yard.clocks.map((t) => [t, 'clock']), ...yard.parkedShown.map((t) => [t, 'parked'])]
    return (
        <tr className="relative border-b border-border-light text-[13px] animate-fade-in motion-reduce:animate-none last:border-b-0">
            <td
                className={`py-1 pl-4 pr-3 align-top [@container_(min-width:860px)]:pr-0 ${late.length ? "relative before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-status-danger before:content-['']" : ''}`}
            >
                <DispatchPlantName plant={plant} />
            </td>
            <td data-label="Trucks in Rotation" className="px-3 py-1 align-top">
                <DispatchRotationCell rotation={rotation} />
            </td>
            <td data-label="In Yard" className="px-3 py-1 align-top">
                {chips.length ? (
                    <DispatchYardChips
                        chips={chips}
                        stages={stages}
                        mixerInfo={mixerInfo}
                        now={now}
                        showAll={showAll}
                    />
                ) : (
                    <span className="text-[13px] text-text-secondary">Yard Clear</span>
                )}
            </td>
            <td data-label="Delayed Operators" className="px-3 py-1 align-top">
                <DispatchDelayedTrucks trucks={sites} mixerInfo={mixerInfo} now={now} showAll={showAll} />
            </td>
            <td data-label="Status" className="px-3 py-1 align-top">
                <DispatchPlantStatus running={!!rotation?.trucks.length} yardsLeft={ordered?.remaining}>
                    {!aujsLive ? (
                        <span className="text-[12px] text-text-secondary">No Schedule</span>
                    ) : noOrders ? (
                        <span className="text-[12px] text-text-secondary">No Orders</span>
                    ) : complete ? (
                        <span className="text-[12px] font-medium text-text-secondary">Complete for the Day</span>
                    ) : late.length ? (
                        <LateJobs late={late} />
                    ) : (
                        <span className="text-[12px] font-medium text-status-active">On Schedule</span>
                    )}
                </DispatchPlantStatus>
            </td>
            <td data-label="Loaded per Hour" className="px-3 py-1 align-top">
                <DispatchLoadingRateCell rate={rate} />
                <ShutDownFilm shown={shutDown} />
                {late.length > 0 && rotation?.idle > 0 && <IdleWhileBehindFilm />}
            </td>
        </tr>
    )
}

function Count({ label, value, tone }) {
    return (
        <span className="inline-flex items-baseline gap-2">
            <span
                key={value}
                className={`font-heading text-[20px] font-semibold leading-none tabular-nums transition-colors duration-300 animate-fade-in-fast motion-reduce:animate-none ${tone || 'text-text-primary'}`}
            >
                {value}
            </span>
            <span className="text-[13px] text-text-secondary">{label}</span>
        </span>
    )
}

/** Every plant on one row: its trucks in rotation, trucks waiting in its yard on a clock that turns
 *  red at 20 minutes, its mixers on one job site over an hour, its status against the AUJS
 *  schedule, and what it loads an hour. Sized to fit one screen; Full Screen scales it until every plant and
 *  truck shows with nothing to scroll. */
export default function DispatchView() {
    const { preferences } = usePreferences()
    const { feed, isLoading, mixerInfo, now, plants, trucks } = useDispatchYard(preferences.selectedRegion?.code || '')
    const [fitRef, screenHeight] = useFitToScreen()
    const { boxRef, contentRef, enter, exit, isFull } = useDispatchFullScreen()
    const [showParked, setShowParked] = useState(() => localStorage.getItem(SHOW_PARKED_KEY) === 'true')
    const scoreMinutes = feed?.score_minutes ?? DEFAULT_SCORE_MINUTES

    const [tab, setTab] = useState(() => (localStorage.getItem(TAB_KEY) === 'statistics' ? 'statistics' : 'live'))
    // The board fits one screen. Statistics runs longer and scrolls with the page.
    const fitHeight = tab === 'live' ? screenHeight : null
    const changeTab = (value) => {
        setTab(value)
        localStorage.setItem(TAB_KEY, value)
    }

    const changeShowParked = (value) => {
        setShowParked(value)
        localStorage.setItem(SHOW_PARKED_KEY, String(value))
    }

    const today = useMemo(() => trucks.filter((t) => isSameDispatchDay(t.updated_at, now)), [trucks, now])

    // Only an active truck running on its clock is waiting in the yard; any other truck in a yard is
    // parked, and shows only with Parked Trucks on.
    const yardByPlant = useMemo(() => {
        const groups = new Map()
        const group = (code) => {
            if (!groups.has(code)) groups.set(code, { clocks: [], parked: [] })
            return groups.get(code)
        }
        for (const truck of today) {
            if (!truck.in_yard) continue
            const g = group(truck.plant_code)
            if (isOnYardClock(truck, now)) g.clocks.push(truck)
            else g.parked.push(truck)
        }
        for (const g of groups.values()) {
            g.clocks.sort((a, b) => compareTrucks(a, b, now))
            g.parked.sort((a, b) => String(a.truck_name).localeCompare(String(b.truck_name)))
        }
        return groups
    }, [today, now])

    const rotationByPlant = useMemo(() => {
        const groups = new Map()
        const tickets = lastTickets(feed, now)
        for (const truck of trucks) {
            const isEmpty = isOnRoadEmpty(truck, now)
            const stage = rotationStage(truck, tickets, now)
            if (!stage && !isEmpty) continue
            const plant = truck.in_yard
                ? truck.plant_code
                : truck.last_plant_code || mixerInfo.get(truck.mixer_id)?.assignedPlant
            const code = String(plant || '').toUpperCase()
            if (!code) continue
            if (!groups.has(code)) groups.set(code, { emptyTrucks: [], over: 0, trucks: [] })
            const g = groups.get(code)
            if (isEmpty) {
                g.emptyTrucks.push(truck)
                continue
            }
            const onClock = truck.in_yard && isOnYardClock(truck, now)
            if (onClock && timerState(elapsedMs(truck.timer_started_at, now)) === 'over') g.over += 1
            g.trucks.push({ stage, truck })
        }
        for (const g of groups.values()) {
            g.trucks = queueLoading(g.trucks, tickets)
            for (const { stage } of g.trucks) g[stage] = (g[stage] || 0) + 1
        }
        return groups
    }, [trucks, feed, now, mixerInfo])

    const sitesByPlant = useMemo(() => {
        const groups = new Map()
        for (const truck of today) {
            if (truck.in_yard || !truck.site_since || !isSameDispatchDay(truck.site_since, now)) continue
            if (now - new Date(truck.site_since).getTime() < JOB_SITE_LIMIT_MS) continue
            if (!isTruckActive(truck, now)) continue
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
    const yards = useMemo(() => yardsByPlant(feed, now), [feed, now])
    const aujs = aujsState(feed, now)

    const orderedPlants = useMemo(() => plants.filter((p) => p.plant_code !== 'HQ').sort(byPlantCode), [plants])

    const empty = { clocks: [], parked: [] }
    const parkedCount = orderedPlants.reduce((n, p) => n + (yardByPlant.get(p.plant_code) || empty).parked.length, 0)
    const yardage = (field) =>
        yards
            ? Math.round(
                  orderedPlants.reduce((n, p) => n + (Number(yards[p.plant_code]?.[field]) || 0), 0)
              ).toLocaleString()
            : '\u2013'
    const siteCount = orderedPlants.reduce(
        (n, p) => n + (sitesByPlant.get(String(p.plant_code).toUpperCase())?.length || 0),
        0
    )
    const behind = orderedPlants.filter((p) => lateByPlant.has(p.plant_code)).length
    const rotationTotal = orderedPlants.reduce(
        (n, p) => n + (rotationByPlant.get(String(p.plant_code).toUpperCase())?.trucks.length || 0),
        0
    )
    const unknownStages = ['yard', 'road'].filter((stage) =>
        orderedPlants.some((p) => rotationByPlant.get(String(p.plant_code).toUpperCase())?.[stage])
    )
    const danger = (n) => (n ? 'text-status-danger' : undefined)

    const actions = (
        <>
            <SettingsMenu>
                <SettingsHeading>Show on the Board</SettingsHeading>
                <BoardSwitch
                    label="Parked Trucks"
                    count={parkedCount}
                    checked={showParked}
                    onChange={changeShowParked}
                />
                {feed?.score_minutes && (
                    <>
                        <SettingsHeading>Yard Efficiency for Everyone</SettingsHeading>
                        <BoardNumber
                            label="Counts Visits Under"
                            unit="minutes"
                            value={scoreMinutes}
                            min={1}
                            max={120}
                            onChange={saveScoreMinutes}
                        />
                    </>
                )}
            </SettingsMenu>
            <DispatchFullScreenButton isFull={isFull} onClick={isFull ? exit : enter} />
        </>
    )

    return (
        <div
            ref={fitRef}
            className={`flex flex-col bg-bg-secondary ${fitHeight ? 'overflow-hidden' : ''}`}
            // eslint-disable-next-line react/forbid-dom-props
            style={fitHeight ? { height: fitHeight } : undefined}
        >
            <div ref={boxRef} className={isFull ? 'fixed inset-0 z-panel overflow-hidden bg-bg-secondary' : 'contents'}>
                <div ref={contentRef} className={isFull ? 'absolute left-0 top-0 origin-top-left' : 'contents'}>
                    {!isFull && (
                        <PageHeader
                            title="Dispatch"
                            actions={tab === 'live' && actions}
                            tabs={TABS}
                            activeTab={tab}
                            onTabChange={changeTab}
                        />
                    )}
                    {tab === 'statistics' ? (
                        <TabFadeIn animationKey="statistics" className="flex flex-1 flex-col">
                            <DispatchStatisticsView
                                isLoading={isLoading}
                                limit={scoreMinutes}
                                plants={orderedPlants}
                                refreshKey={feed?.last_push_at}
                            />
                        </TabFadeIn>
                    ) : (
                        <TabFadeIn animationKey="live" className="flex min-h-0 flex-1 flex-col">
                            <div className="flex shrink-0 items-center gap-4 px-4 pb-3 pt-3 md:px-6">
                                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-1 xl:gap-x-8">
                                    <Count label="Total Yardage" value={yardage('total')} />
                                    <Count label="Remaining Yardage" value={yardage('remaining')} />
                                    <Count label="Trucks in Rotation" value={rotationTotal} />
                                    <Count label="Plants Behind Schedule" value={behind} tone={danger(behind)} />
                                    <Count
                                        label="Trucks Delayed (1+ Hour on Site)"
                                        value={siteCount}
                                        tone={danger(siteCount)}
                                    />
                                    <DispatchStageLegend unknown={unknownStages} />
                                </div>
                                {isFull && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
                            </div>
                            <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 md:px-6">
                                {!isLoading && orderedPlants.length === 0 ? (
                                    <NoPlants />
                                ) : (
                                    <section
                                        aria-label="Live"
                                        tabIndex={isFull ? undefined : 0}
                                        className="dispatch-board min-h-0 flex-1 overflow-y-auto overflow-x-hidden rounded-card border border-border-light bg-bg-primary animate-fade-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                                    >
                                        <table className="w-full border-collapse">
                                            <thead className="sticky top-0 z-[1] bg-bg-primary">
                                                <tr>
                                                    <DispatchColumnHead
                                                        className="w-[min(198px,13cqw)] pl-4"
                                                        label="Plant"
                                                        note="Number and name"
                                                    />
                                                    <DispatchColumnHead
                                                        className="w-[min(234px,16cqw)]"
                                                        label="Trucks in Rotation"
                                                        note="Running now, by stage"
                                                    />
                                                    <DispatchColumnHead label="In Yard" note="Longest wait first" />
                                                    <DispatchColumnHead
                                                        className="w-[min(185px,11.6cqw)]"
                                                        label="Delayed Operators"
                                                        note="Over 1 hour on site"
                                                    />
                                                    <DispatchColumnHead
                                                        className="w-[min(210px,13cqw)]"
                                                        label="Status"
                                                        note="Against the schedule"
                                                    />
                                                    <DispatchColumnHead
                                                        className="w-[clamp(140px,34cqw_-_300px,260px)]"
                                                        label="Loaded per Hour"
                                                        note="Yards, trucks and batching today"
                                                    />
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {isLoading && <LoadingRows labels={COLUMNS} />}
                                                {!isLoading &&
                                                    orderedPlants.map((plant) => {
                                                        const yard = yardByPlant.get(plant.plant_code) || empty
                                                        const rotation = rotationByPlant.get(
                                                            String(plant.plant_code).toUpperCase()
                                                        )
                                                        return (
                                                            <PlantRow
                                                                key={plant.plant_code}
                                                                plant={plant}
                                                                yard={{
                                                                    ...yard,
                                                                    parkedShown: showParked ? yard.parked : []
                                                                }}
                                                                sites={
                                                                    sitesByPlant.get(
                                                                        String(plant.plant_code).toUpperCase()
                                                                    ) || []
                                                                }
                                                                late={lateByPlant.get(plant.plant_code) || []}
                                                                yards={yards}
                                                                rotation={rotation}
                                                                shutDown={isShutDownForDay(
                                                                    feed,
                                                                    plant.plant_code,
                                                                    !!rotation?.trucks.length,
                                                                    now
                                                                )}
                                                                rate={loadingRate(feed, plant.plant_code, now)}
                                                                aujsLive={aujs === 'live'}
                                                                mixerInfo={mixerInfo}
                                                                now={now}
                                                                showAll={isFull}
                                                            />
                                                        )
                                                    })}
                                            </tbody>
                                        </table>
                                    </section>
                                )}
                            </div>
                        </TabFadeIn>
                    )}
                </div>
            </div>
        </div>
    )
}
