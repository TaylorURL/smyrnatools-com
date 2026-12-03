import React, { useEffect, useMemo, useRef, useState } from 'react'

import AssetListSkeleton from '../../components/assets/AssetListSkeleton'
import TabFadeIn from '../../components/layout/TabFadeIn'
import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { usePreferences } from '../../context/preferences/PreferencesContext'
import useAssetData from '../../hooks/assets/useAssetData'
import useAssetStatistics from '../../hooks/statistics/useAssetStatistics'
import { useAssetStatisticsSections } from '../../hooks/statistics/useAssetStatisticsSections'
import useStatisticsPeriod from '../../hooks/statistics/useStatisticsPeriod'
import AssetStatisticsAgingPage from './parts/AssetStatisticsAgingPage'
import AssetStatisticsCleanlinessPage from './parts/AssetStatisticsCleanlinessPage'
import { AssetStatisticsControls } from './parts/AssetStatisticsControls'
import AssetStatisticsFleetStatusPage from './parts/AssetStatisticsFleetStatusPage'
import AssetStatisticsHoursPage from './parts/AssetStatisticsHoursPage'
import AssetStatisticsIssuesPage from './parts/AssetStatisticsIssuesPage'
import { AssetStatisticsKPIStrip } from './parts/AssetStatisticsKPIStrip'
import AssetStatisticsOperatorsPage from './parts/AssetStatisticsOperatorsPage'
import AssetStatisticsOverviewPage from './parts/AssetStatisticsOverviewPage'
import AssetStatisticsPlantDistributionPage from './parts/AssetStatisticsPlantDistributionPage'
import AssetStatisticsServicePage from './parts/AssetStatisticsServicePage'
import AssetStatisticsShopPerformancePage from './parts/AssetStatisticsShopPerformancePage'
import { AssetStatisticsSectionTabs, AssetStatisticsSidebar } from './parts/AssetStatisticsSidebar'
import AssetStatisticsVerificationPage from './parts/AssetStatisticsVerificationPage'

/** Statistics for any asset type, set by `config`. It loads its own data with `useAssetData`, and
 *  the plant and date controls at the top apply to every section. */
function AssetStatisticsView({ config, onSelectAsset }) {
    const { preferences } = usePreferences()
    const accentColor = preferences.accentColor || DEFAULT_ACCENT_COLOR
    const [activeSection, setActiveSection] = useState('overview')
    const [selectedPlant, setSelectedPlant] = useState('')
    const periodState = useStatisticsPeriod('month')

    // This page filters on its own, so `useAssetData` gets blank filters and a do-nothing writer.
    const updateFilterRef = useRef(() => {})
    const { isLoading, items, operators, plants, regionPlantCodes } = useAssetData({
        config,
        onResetSelectedPlant: () => {},
        preferences,
        searchText: '',
        selectedPlant: '',
        updateFilterRef
    })

    const stats = useAssetStatistics({
        config,
        dateRange: periodState.range.current,
        items,
        operators,
        plants,
        regionPlantCodes,
        selectedPlant
    })

    const sections = useAssetStatisticsSections({ config, summary: stats.summary })

    // If the open section disappears after a filter change, show the first one instead.
    const safeActiveSection = useMemo(() => {
        if (sections.some((section) => section.id === activeSection)) return activeSection
        return sections[0]?.id || 'overview'
    }, [activeSection, sections])

    const sectionMeta = useMemo(
        () => sections.find((section) => section.id === safeActiveSection) || sections[0],
        [safeActiveSection, sections]
    )

    // Scroll to the top on a new section. The scrolling element depends on the layout, so reset
    // every `[data-content-scroll]` element, as App.jsx does.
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

    const commonPageProps = {
        accentColor,
        config,
        onSelectAsset,
        stats
    }

    const renderActiveSection = () => {
        switch (safeActiveSection) {
            case 'fleetStatus':
                return <AssetStatisticsFleetStatusPage {...commonPageProps} />
            case 'plants':
                return <AssetStatisticsPlantDistributionPage {...commonPageProps} />
            case 'service':
                return <AssetStatisticsServicePage {...commonPageProps} />
            case 'hours':
                return <AssetStatisticsHoursPage {...commonPageProps} />
            case 'shopPerformance':
                return <AssetStatisticsShopPerformancePage {...commonPageProps} />
            case 'verification':
                return <AssetStatisticsVerificationPage {...commonPageProps} />
            case 'cleanliness':
                return <AssetStatisticsCleanlinessPage {...commonPageProps} />
            case 'operators':
                return <AssetStatisticsOperatorsPage {...commonPageProps} />
            case 'issues':
                return <AssetStatisticsIssuesPage {...commonPageProps} />
            case 'aging':
                return <AssetStatisticsAgingPage {...commonPageProps} />
            case 'overview':
            default:
                return <AssetStatisticsOverviewPage {...commonPageProps} onSelectSection={setActiveSection} />
        }
    }

    return (
        <div className="flex-1 min-h-0 overflow-y-auto animate-fade-in-fast" data-content-scroll>
            <div className="px-4 sm:px-6 lg:px-8 py-5 flex flex-col gap-5">
                <div className="flex items-center flex-wrap gap-2">
                    <AssetStatisticsControls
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

                <AssetStatisticsKPIStrip config={config} summary={stats.summary} />

                <AssetStatisticsSectionTabs
                    activeSection={safeActiveSection}
                    onSelect={setActiveSection}
                    sections={sections}
                />

                <div className="flex gap-6 items-start">
                    <AssetStatisticsSidebar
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

export default AssetStatisticsView
