import React, { useEffect, useMemo, useState } from 'react'

import TabFadeIn from '../../components/layout/TabFadeIn'
import useDispatchScoreDays from '../../hooks/dispatch/useDispatchScoreDays'
import useDispatchScores from '../../hooks/dispatch/useDispatchScores'
import useDispatchStaffing from '../../hooks/dispatch/useDispatchStaffing'
import useIsITAccess from '../../hooks/roles/useIsITAccess'
import useStatisticsPeriod from '../../hooks/statistics/useStatisticsPeriod'
import { dispatchWindow, STAFFING_HISTORY_START, YARD_HISTORY_START } from '../../utils/dispatch/DispatchPeriodUtility'
import { yardScoreRows, yardScoreSummary, yardStandings } from '../../utils/dispatch/DispatchScoreUtility'
import { staffingRows, staffingStandings, staffingSummary } from '../../utils/dispatch/DispatchStaffingUtility'
import { getTodayDate } from '../../utils/plans/PlanUtility'
import { DispatchStatisticsKPIStrip } from './parts/DispatchStatisticsKPIStrip'
import { DispatchStatisticsStaffingKPIStrip } from './parts/DispatchStatisticsStaffingKPIStrip'
import { DispatchStatisticsStaffingPage } from './parts/DispatchStatisticsStaffingPage'
import { DispatchStatisticsYardScoresPage } from './parts/DispatchStatisticsYardScoresPage'
import { StatisticsControls } from './parts/StatisticsControls'
import { StatisticsSectionTabs, StatisticsSidebar } from './parts/StatisticsSidebar'
import { StatisticsSkeleton } from './parts/StatisticsSkeleton'

/** Every Dispatch statistics page in menu order, each with its own headline figures. A new page is one more entry; one
 *  marked `itOnly` shows for the IT Access role alone. */
const SECTIONS = [
    {
        KPIStrip: DispatchStatisticsKPIStrip,
        Page: DispatchStatisticsYardScoresPage,
        describe: (limit) => `How often each plant gets trucks back out of its yard in under ${limit} minutes.`,
        id: 'yardScores',
        label: 'Yard Efficiency'
    },
    {
        KPIStrip: DispatchStatisticsStaffingKPIStrip,
        Page: DispatchStatisticsStaffingPage,
        describe: () =>
            "An estimate of whether each plant used just enough operators for the day's loads, and which plants need more.",
        id: 'operatorStaffing',
        itOnly: true,
        label: 'Operator Staffing'
    }
]

/** Statistics for Dispatch, laid out like the asset statistics. The dates and plant at the top apply to every
 *  section; the headline figures stay the region's, and a plant keeps its rank among all plants. */
export default function DispatchStatisticsView({ isLoading, limit, plants, refreshKey }) {
    const [activeSection, setActiveSection] = useState(SECTIONS[0].id)
    const [selectedPlant, setSelectedPlant] = useState('')
    const periodState = useStatisticsPeriod('month')
    const chosen = periodState.range.current
    const today = getTodayDate()
    const yardWindow = useMemo(() => dispatchWindow(chosen, YARD_HISTORY_START, today), [chosen, today])
    const staffingWindow = useMemo(() => dispatchWindow(chosen, STAFFING_HISTORY_START, today), [chosen, today])
    // The feed pushes every few seconds; the figures by day are read again every ten minutes of it.
    const slowKey = refreshKey?.slice(0, 15)

    const plantCodes = useMemo(() => plants.map((plant) => plant.plant_code), [plants])
    const plantNames = useMemo(() => new Map(plants.map((plant) => [plant.plant_code, plant.plant_name])), [plants])
    const {
        failed: scoresFailed,
        isLoading: scoresLoading,
        isStale: scoresStale,
        scores
    } = useDispatchScores({ limitMinutes: limit, plantCodes, refreshKey, window: yardWindow })

    const rows = useMemo(() => yardScoreRows(plants, scores), [plants, scores])
    const summary = useMemo(() => yardScoreSummary(rows), [rows])
    const standings = useMemo(() => yardStandings(rows, summary.score), [rows, summary])
    const scoreDays = useDispatchScoreDays({
        limitMinutes: limit,
        plantCodes,
        refreshKey: slowKey,
        window: yardWindow
    })

    const isIT = useIsITAccess()
    const sections = useMemo(
        () =>
            SECTIONS.filter((section) => isIT || !section.itOnly).map((section) => ({
                ...section,
                description: section.describe(limit)
            })),
        [isIT, limit]
    )
    const {
        days,
        failed,
        isLoading: staffingLoading,
        isStale: staffingStale
    } = useDispatchStaffing({ enabled: isIT, plantCodes, refreshKey: slowKey, window: staffingWindow })
    const staffing = useMemo(() => {
        const staffed = staffingRows(plants, days, staffingWindow)
        return {
            failed,
            rows: staffed,
            standings: staffingStandings(staffed),
            summary: staffingSummary(staffed)
        }
    }, [days, failed, plants, staffingWindow])

    // A plant that leaves the region in view would otherwise keep filtering the page down to nothing.
    useEffect(() => {
        if (selectedPlant && !plantNames.has(selectedPlant)) setSelectedPlant('')
    }, [plantNames, selectedPlant])

    useEffect(() => {
        document.querySelectorAll('[data-content-scroll]').forEach((el) => el.scrollTo?.({ top: 0 }))
    }, [activeSection])

    if (isLoading || scoresLoading) return <StatisticsSkeleton />

    const { KPIStrip, Page, description, id, label } =
        sections.find((section) => section.id === activeSection) || sections[0]
    const isStaffing = id === 'operatorStaffing'
    if (isStaffing && staffingLoading) return <StatisticsSkeleton />
    // Figures for the dates before stay in view, dimmed, until the ones for the new dates arrive.
    const isStale = isStaffing ? staffingStale : scoresStale
    const dimmed = isStale ? 'opacity-50' : ''

    return (
        <div className="flex-1 animate-fade-in-fast">
            <div className="flex flex-col gap-4 px-4 pb-6 pt-4 md:px-6">
                <StatisticsControls
                    anchor={periodState.anchor}
                    availablePlantCodes={plantCodes}
                    customEnd={periodState.customEnd}
                    customStart={periodState.customStart}
                    noPlantsMessage="No plants in scope"
                    period={periodState.period}
                    plantNames={plantNames}
                    range={periodState.range}
                    selectedPlant={selectedPlant}
                    setAnchor={periodState.setAnchor}
                    setCustomEnd={periodState.setCustomEnd}
                    setCustomStart={periodState.setCustomStart}
                    setPeriod={periodState.setPeriod}
                    setSelectedPlant={setSelectedPlant}
                />

                <div className={dimmed} aria-busy={isStale}>
                    <KPIStrip
                        failed={scoresFailed}
                        limit={limit}
                        staffing={staffing}
                        staffingWindow={staffingWindow}
                        standings={standings}
                        summary={summary}
                        yardWindow={yardWindow}
                    />
                </div>

                <StatisticsSectionTabs activeSection={activeSection} onSelect={setActiveSection} sections={sections} />

                <div className="flex gap-6 items-start">
                    <StatisticsSidebar activeSection={activeSection} onSelect={setActiveSection} sections={sections} />
                    <TabFadeIn animationKey={activeSection} className="flex-1 min-w-0 flex flex-col gap-4">
                        <div className="flex flex-col gap-1">
                            <h2 className="m-0 font-heading text-[15px] md:text-[20px] font-semibold leading-tight text-text-primary">
                                {label}
                            </h2>
                            <span className="text-[13px] text-text-secondary">{description}</span>
                        </div>
                        <div className={`flex flex-col gap-4 ${dimmed}`} aria-busy={isStale}>
                            <Page
                                failed={scoresFailed}
                                limit={limit}
                                rows={rows}
                                scoreDays={scoreDays}
                                selectedPlant={selectedPlant}
                                staffing={staffing}
                                staffingWindow={staffingWindow}
                                standings={standings}
                                summary={summary}
                                yardWindow={yardWindow}
                            />
                        </div>
                    </TabFadeIn>
                </div>
            </div>
        </div>
    )
}
