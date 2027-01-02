import React, { Suspense, useEffect, useRef, useState } from 'react'

import PageHeader from '../../components/layout/PageHeader'
import TabFadeIn from '../../components/layout/TabFadeIn'
import useDispatchBoard from '../../hooks/dispatch/useDispatchBoard'
import useDispatchFullScreen from '../../hooks/dispatch/useDispatchFullScreen'
import useDroneRotation from '../../hooks/dispatch/useDroneRotation'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import APIService from '../../services/network/APIService'
import { YARD_LIMIT_MS } from '../../utils/dispatch/DispatchTimerUtility'
import { lazyWithRecovery } from '../../utils/network/ChunkRecoveryUtility'
import DispatchStatisticsView from '../statistics/DispatchStatisticsView'
import { LoadingRows, NoPlants } from './parts/DispatchBoardStates'
import DispatchColumnHead from './parts/DispatchColumnHead'
import DispatchDroneSettings from './parts/DispatchDroneSettings'
import DispatchFullScreenButton from './parts/DispatchFullScreenButton'
import DispatchPlantRow from './parts/DispatchPlantRow'
import { BoardNumber, BoardSwitch, SettingsHeading, SettingsMenu } from './parts/DispatchSettingsMenu'
import DispatchTotals from './parts/DispatchTotals'

/** Its own file, since it brings the 3D library with it. */
const DispatchDroneView = lazyWithRecovery(() => import('./parts/DispatchDroneView'))

const COLUMNS = ['Trucks in Rotation', 'In Yard', 'Delayed Operators', 'Status', 'Loaded per Hour']
const SHOW_PARKED_KEY = 'dispatch.showParked'
/** The yard score's limit until the feed row, which holds the one everybody shares, has been read: the same as
 *  the Live tab's. */
const DEFAULT_SCORE_MINUTES = YARD_LIMIT_MS / 60000
const TAB_KEY = 'dispatch.openTab'
const TABS = [
    { id: 'drone', label: 'Drone View' },
    { id: 'live', label: 'Live' },
    { id: 'statistics', label: 'Statistics' }
]

/** Scrolling areas narrower than this leave the board's card under the 860px where index.css stacks
 *  its plants: 860 plus the page's gutters and the card's border. */
const STACKED_BELOW = 910

/** Keeps the page exactly as tall as the scrolling area it sits in, so the table scrolls inside its card.
 *  Stacked plants are too tall for that, so there the height is null and the page scrolls. */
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

/** Saves the yard score's limit for everybody. The new value comes back to every open page on the feed row. */
async function saveScoreMinutes(minutes) {
    try {
        const { res } = await APIService.post('/dispatch-service/settings', { minutes, source: 'settings' })
        return !!res?.ok
    } catch {
        return false
    }
}

/** Every plant on one row, sized to fit one screen. Full Screen scales it until every plant and truck shows
 *  with nothing to scroll. */
export default function DispatchView() {
    const { preferences } = usePreferences()
    const board = useDispatchBoard(preferences.selectedRegion?.code || '')
    const { aujsLive, feed, isLoading, mixerInfo, now, orderedPlants, rows, yards } = board
    const [fitRef, screenHeight] = useFitToScreen()
    const { boxRef, contentRef, enter, exit, isFull } = useDispatchFullScreen()
    const [showParked, setShowParked] = useState(() => localStorage.getItem(SHOW_PARKED_KEY) === 'true')
    const scoreMinutes = feed?.score_minutes ?? DEFAULT_SCORE_MINUTES

    const [tab, setTab] = useState(() => {
        const held = localStorage.getItem(TAB_KEY)
        return TABS.some(({ id }) => id === held) ? held : 'drone'
    })
    const isDrone = tab === 'drone'
    const view = useDroneRotation(
        rows.map(({ code }) => code),
        isDrone
    )
    // The board and the Drone View fit one screen. Statistics runs longer and scrolls with the page.
    const fitHeight = tab === 'statistics' ? null : screenHeight
    const changeTab = (value) => {
        setTab(value)
        localStorage.setItem(TAB_KEY, value)
    }

    const changeShowParked = (value) => {
        setShowParked(value)
        localStorage.setItem(SHOW_PARKED_KEY, String(value))
    }

    const parkedCount = rows.reduce((n, { yard }) => n + yard.parked.length, 0)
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
                {isDrone && <DispatchDroneSettings plants={orderedPlants} view={view} />}
                {!isDrone && feed?.score_minutes && (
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
    const totals = (
        <DispatchTotals rows={rows} yards={yards}>
            {isFull && actions}
        </DispatchTotals>
    )
    // Full Screen scales the board to fit. The Drone View draws itself to fill the screen instead.
    const fullCls = isDrone ? 'absolute inset-0 flex flex-col' : 'absolute left-0 top-0 origin-top-left'

    return (
        <div
            ref={fitRef}
            className={`flex flex-col bg-bg-secondary ${fitHeight ? 'overflow-hidden' : ''}`}
            // eslint-disable-next-line react/forbid-dom-props
            style={fitHeight ? { height: fitHeight } : undefined}
        >
            <div ref={boxRef} className={isFull ? 'fixed inset-0 z-panel overflow-hidden bg-bg-secondary' : 'contents'}>
                <div ref={isDrone ? undefined : contentRef} className={isFull ? fullCls : 'contents'}>
                    {!isFull && (
                        <PageHeader
                            title="Dispatch"
                            actions={tab !== 'statistics' && actions}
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
                    ) : isDrone && (isLoading || rows.length > 0) ? (
                        <TabFadeIn animationKey="drone" className="flex min-h-0 flex-1 flex-col">
                            {totals}
                            <Suspense fallback={<div className="min-h-80 flex-1 bg-bg-tertiary" />}>
                                <DispatchDroneView board={board} showParked={showParked} view={view} />
                            </Suspense>
                        </TabFadeIn>
                    ) : (
                        <TabFadeIn animationKey="live" className="flex min-h-0 flex-1 flex-col">
                            {totals}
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
                                                    rows.map((row) => (
                                                        <DispatchPlantRow
                                                            key={row.code}
                                                            row={row}
                                                            aujsLive={aujsLive}
                                                            mixerInfo={mixerInfo}
                                                            now={now}
                                                            showAll={isFull}
                                                            showParked={showParked}
                                                            yards={yards}
                                                        />
                                                    ))}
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
