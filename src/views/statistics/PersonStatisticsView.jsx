import React, { useEffect, useMemo, useState } from 'react'

import AssetListSkeleton from '../../components/assets/AssetListSkeleton'
import TabFadeIn from '../../components/layout/TabFadeIn'
import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { usePreferences } from '../../context/preferences/PreferencesContext'
import usePersonStatistics from '../../hooks/statistics/usePersonStatistics'
import { usePersonStatisticsSections } from '../../hooks/statistics/usePersonStatisticsSections'
import useStatisticsPeriod from '../../hooks/statistics/useStatisticsPeriod'
import { OperatorService } from '../../services/operators/OperatorService'
import { PlantService } from '../../services/plants/PlantService'
import { UserService } from '../../services/users/UserService'
import { PersonStatisticsControls } from './parts/PersonStatisticsControls'
import { PersonStatisticsKPIStrip } from './parts/PersonStatisticsKPIStrip'
import {
    PersonStatisticsActivityPage,
    PersonStatisticsCoveragePage,
    PersonStatisticsHiringTrainingPage,
    PersonStatisticsOverviewPage,
    PersonStatisticsPlantsPage,
    PersonStatisticsRatingPage,
    PersonStatisticsRolesPage,
    PersonStatisticsStatusPage
} from './parts/PersonStatisticsPages'
import { PersonStatisticsSectionTabs, PersonStatisticsSidebar } from './parts/PersonStatisticsSidebar'

/**
 * Statistics dashboard for an operator or manager roster. Owns its own
 * fetch so the surface is fully decoupled from the list view's state —
 * tab switches keep both views responsive. The layout mirrors the asset
 * Statistics surface (KPI strip, sticky sidebar, mobile section tabs)
 * so the two products feel like one.
 */
function PersonStatisticsView({ kind }) {
    const { preferences } = usePreferences()
    const accentColor = preferences.accentColor || DEFAULT_ACCENT_COLOR
    const [activeSection, setActiveSection] = useState('overview')
    const [selectedPlant, setSelectedPlant] = useState('')
    const periodState = useStatisticsPeriod('month')
    const [items, setItems] = useState([])
    const [plants, setPlants] = useState([])
    const [regionPlantCodes, setRegionPlantCodes] = useState(null)
    const [isLoading, setIsLoading] = useState(true)

    /** Self-contained data load — runs once on mount and whenever the user
     *  swaps regions. The list view has its own loader; statistics
     *  intentionally re-fetches so it always reads a fresh roster snapshot
     *  on tab focus. */
    useEffect(() => {
        let cancelled = false
        async function load() {
            setIsLoading(true)
            try {
                const codes = await PlantService.getAllowedPlantCodes(preferences.selectedRegion?.code)
                if (cancelled) return
                setRegionPlantCodes(codes)
                const [people, plantList] = await Promise.all([
                    kind === 'operators'
                        ? OperatorService.fetchOperators()
                        : UserService.getAllUsersWithProfilesAndRoles(),
                    preferences.selectedRegion?.code
                        ? PlantService.fetchRegionPlants(preferences.selectedRegion.code)
                        : PlantService.fetchPlants()
                ])
                if (cancelled) return
                setItems(Array.isArray(people) ? people : [])
                setPlants(Array.isArray(plantList) ? plantList : [])
            } catch {
                if (!cancelled) {
                    setItems([])
                    setPlants([])
                }
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }
        load()
        return () => {
            cancelled = true
        }
    }, [kind, preferences.selectedRegion?.code])

    const stats = usePersonStatistics({
        dateRange: periodState.range.current,
        items,
        kind,
        plants,
        regionPlantCodes,
        selectedPlant
    })

    const sections = usePersonStatisticsSections({ kind, summary: stats.summary })

    const safeActiveSection = useMemo(() => {
        if (sections.some((section) => section.id === activeSection)) return activeSection
        return sections[0]?.id || 'overview'
    }, [activeSection, sections])

    const sectionMeta = useMemo(
        () => sections.find((section) => section.id === safeActiveSection) || sections[0],
        [safeActiveSection, sections]
    )

    // Reset scroll on every section change. The actual scroll surface lives
    // on the Navigation chrome (`<main data-content-scroll>` in TopBar /
    // TwoLevel / Mobile variants), not inside this view, so we use the same
    // `[data-content-scroll]` selector App.jsx uses for view-level resets.
    // Hits every marked scroll container (Navigation wrapper + this view's
    // own inner container) so the user lands at the top of the new page
    // regardless of which layout is active.
    useEffect(() => {
        if (typeof document === 'undefined') return
        document.querySelectorAll('[data-content-scroll]').forEach((el) => {
            if (typeof el?.scrollTo === 'function') el.scrollTo({ top: 0 })
            else if (el) el.scrollTop = 0
        })
    }, [safeActiveSection])

    if (isLoading && items.length === 0) {
        return (
            <div className="flex-1 min-h-0 overflow-y-auto animate-fade-in-fast">
                <AssetListSkeleton viewMode="list" />
            </div>
        )
    }

    const commonProps = { accentColor, kind, stats }
    const renderActiveSection = () => {
        switch (safeActiveSection) {
            case 'status':
                return <PersonStatisticsStatusPage {...commonProps} />
            case 'plants':
                return <PersonStatisticsPlantsPage {...commonProps} />
            case 'roles':
                return <PersonStatisticsRolesPage {...commonProps} />
            case 'hiringTraining':
                return <PersonStatisticsHiringTrainingPage {...commonProps} />
            case 'rating':
                return <PersonStatisticsRatingPage {...commonProps} />
            case 'activity':
                return <PersonStatisticsActivityPage {...commonProps} />
            case 'coverage':
                return <PersonStatisticsCoveragePage {...commonProps} />
            case 'overview':
            default:
                return <PersonStatisticsOverviewPage {...commonProps} onSelectSection={setActiveSection} />
        }
    }

    return (
        <div className="flex-1 min-h-0 overflow-y-auto animate-fade-in-fast" data-content-scroll>
            <div className="px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-5">
                <div className="flex items-center flex-wrap gap-2">
                    <PersonStatisticsControls
                        accentColor={accentColor}
                        anchor={periodState.anchor}
                        availablePlantCodes={stats.availablePlantCodes}
                        customEnd={periodState.customEnd}
                        customStart={periodState.customStart}
                        period={periodState.period}
                        plantNames={stats.plantNames}
                        range={periodState.range}
                        selectedPlant={selectedPlant}
                        setAnchor={periodState.setAnchor}
                        setCustomEnd={periodState.setCustomEnd}
                        setCustomStart={periodState.setCustomStart}
                        setPeriod={periodState.setPeriod}
                        setSelectedPlant={setSelectedPlant}
                    />
                </div>

                <PersonStatisticsKPIStrip kind={kind} summary={stats.summary} />

                <PersonStatisticsSectionTabs
                    activeSection={safeActiveSection}
                    onSelect={setActiveSection}
                    sections={sections}
                />

                <div className="flex gap-6 items-start">
                    <PersonStatisticsSidebar
                        activeSection={safeActiveSection}
                        onSelect={setActiveSection}
                        sections={sections}
                    />
                    <TabFadeIn animationKey={safeActiveSection} className="flex-1 min-w-0 flex flex-col gap-4">
                        {sectionMeta && (
                            <div className="flex flex-col gap-0.5">
                                <h2 className="m-0 font-heading text-[20px] font-semibold tracking-tight text-text-primary">
                                    {sectionMeta.label}
                                </h2>
                                <span className="text-[13px] text-text-secondary">{sectionMeta.description}</span>
                            </div>
                        )}
                        {renderActiveSection()}
                    </TabFadeIn>
                </div>
            </div>
        </div>
    )
}

export default PersonStatisticsView
