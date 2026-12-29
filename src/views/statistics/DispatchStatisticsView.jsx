import React, { useEffect, useMemo, useState } from 'react'

import Switcher from '../../components/layout/Switcher'
import TabFadeIn from '../../components/layout/TabFadeIn'
import useDispatchScoreDays from '../../hooks/dispatch/useDispatchScoreDays'
import useDispatchScores from '../../hooks/dispatch/useDispatchScores'
import useDispatchStaffing from '../../hooks/dispatch/useDispatchStaffing'
import useIsITAccess from '../../hooks/roles/useIsITAccess'
import { yardScoreRows, yardScoreSummary, yardStandings } from '../../utils/dispatch/DispatchScoreUtility'
import { staffingRows, staffingStandings, staffingSummary } from '../../utils/dispatch/DispatchStaffingUtility'
import { DispatchStatisticsKPIStrip } from './parts/DispatchStatisticsKPIStrip'
import { DispatchStatisticsStaffingKPIStrip } from './parts/DispatchStatisticsStaffingKPIStrip'
import { DispatchStatisticsStaffingPage } from './parts/DispatchStatisticsStaffingPage'
import { DispatchStatisticsYardScoresPage } from './parts/DispatchStatisticsYardScoresPage'
import { StatisticsPlantFilter } from './parts/StatisticsControls'
import { StatisticsSectionTabs, StatisticsSidebar } from './parts/StatisticsSidebar'
import { StatisticsSkeleton } from './parts/StatisticsSkeleton'

const PERIOD_KEY = 'dispatch.scorePeriod'
const PERIODS = [
    { label: 'Today', value: 'today' },
    { label: '7 Days', value: 'week' },
    { label: '30 Days', value: 'month' }
]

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

/** Statistics for Dispatch, laid out like the asset statistics. The period and plant at the top apply to every
 *  section; the headline figures stay the region's, and a plant keeps its rank among all plants. */
export default function DispatchStatisticsView({ isLoading, limit, plants, refreshKey }) {
    const [activeSection, setActiveSection] = useState(SECTIONS[0].id)
    const [selectedPlant, setSelectedPlant] = useState('')
    const [period, setPeriod] = useState(() => {
        const saved = localStorage.getItem(PERIOD_KEY)
        return PERIODS.some(({ value }) => value === saved) ? saved : 'today'
    })
    const changePeriod = (value) => {
        setPeriod(value)
        localStorage.setItem(PERIOD_KEY, value)
    }

    const plantCodes = useMemo(() => plants.map((plant) => plant.plant_code), [plants])
    const plantNames = useMemo(() => new Map(plants.map((plant) => [plant.plant_code, plant.plant_name])), [plants])
    const { scores, isLoading: scoresLoading } = useDispatchScores(plantCodes, period, refreshKey, limit)

    const rows = useMemo(() => yardScoreRows(plants, scores), [plants, scores])
    const summary = useMemo(() => yardScoreSummary(rows), [rows])
    const standings = useMemo(() => yardStandings(rows, summary.score), [rows, summary])
    // The feed pushes every few seconds; the days are read again every ten minutes of it.
    const scoreDays = useDispatchScoreDays(plantCodes, refreshKey?.slice(0, 15), limit)

    const isIT = useIsITAccess()
    const sections = useMemo(
        () =>
            SECTIONS.filter((section) => isIT || !section.itOnly).map((section) => ({
                ...section,
                description: section.describe(limit)
            })),
        [isIT, limit]
    )
    // The feed pushes every few seconds; staffing is read again every ten minutes of it.
    const {
        days,
        failed,
        isLoading: staffingLoading,
        sinceDay
    } = useDispatchStaffing({ enabled: isIT, period, plantCodes, refreshKey: refreshKey?.slice(0, 15) })
    const staffing = useMemo(() => {
        const staffed = staffingRows(plants, days, sinceDay)
        return {
            failed,
            rows: staffed,
            standings: staffingStandings(staffed),
            summary: staffingSummary(staffed)
        }
    }, [days, failed, plants, sinceDay])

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
    if (id === 'operatorStaffing' && staffingLoading) return <StatisticsSkeleton />

    return (
        <div className="flex-1 animate-fade-in-fast">
            <div className="flex flex-col gap-4 px-4 pb-6 pt-4 md:px-6">
                <div className="flex flex-wrap items-center gap-2">
                    <Switcher
                        ariaLabel="Statistics time period"
                        onChange={changePeriod}
                        options={PERIODS}
                        value={period}
                    />
                    <StatisticsPlantFilter
                        availablePlantCodes={plantCodes}
                        noPlantsMessage="No plants in scope"
                        plantNames={plantNames}
                        selectedPlant={selectedPlant}
                        setSelectedPlant={setSelectedPlant}
                    />
                </div>

                <KPIStrip limit={limit} staffing={staffing} standings={standings} summary={summary} />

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
                        <Page
                            limit={limit}
                            rows={rows}
                            scoreDays={scoreDays}
                            selectedPlant={selectedPlant}
                            staffing={staffing}
                            standings={standings}
                            summary={summary}
                        />
                    </TabFadeIn>
                </div>
            </div>
        </div>
    )
}
