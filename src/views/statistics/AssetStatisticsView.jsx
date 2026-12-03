import React, { useEffect, useMemo, useRef, useState } from 'react'

import {
    AssetStatisticsSectionTabs,
    AssetStatisticsSidebar,
    useAssetStatsSections
} from '../../app/components/assets/statistics/AssetStatisticsSidebar'
import AssetStatisticsVerificationPage from '../../app/components/assets/statistics/pages/AssetStatisticsVerificationPage'
import AssetListSkeleton from '../../components/assets/AssetListSkeleton'
import TabFadeIn from '../../components/layout/TabFadeIn'
import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { usePreferences } from '../../context/preferences/PreferencesContext'
import useAssetData from '../../hooks/assets/useAssetData'
import useAssetStatistics from '../../hooks/statistics/useAssetStatistics'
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

/**
 * Statistics dashboard for any asset type, driven entirely by the asset
 * `config`. A sticky rail (tab strip on mobile) picks one sub-page; the KPI
 * strip and the plant / time-range controls sit above the split and scope
 * every sub-page at once.
 *
 * The list and statistics tabs mount exclusively, so this view fetches its
 * own copy of the asset data through `useAssetData` and inherits nothing
 * from the list. That one subscription feeds every section: `stats` is pure
 * memoization over it, and its realtime stream keeps the whole page live
 * with no per-section fetching.
 */
function AssetStatisticsView({ config, onSelectAsset }) {
    const { preferences } = usePreferences()
    const accentColor = preferences.accentColor || DEFAULT_ACCENT_COLOR
    const [activeSection, setActiveSection] = useState('overview')
    const [selectedPlant, setSelectedPlant] = useState('')
    const periodState = useStatisticsPeriod('month')

    // `useAssetData` is shaped for the list view, which hands it search text,
    // a plant filter, and a writer back into its persisted filter store.
    // Statistics scopes items itself, so the filter inputs stay blank to pull
    // the whole region and the writer is a no-op ref that touches nothing.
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

    const sections = useAssetStatsSections({ config, summary: stats.summary })

    // Sections come and go with the data — narrowing the plant filter can
    // drop the one the user is standing on. Fall back to the first available
    // section instead of rendering a page the asset type no longer offers.
    const safeActiveSection = useMemo(() => {
        if (sections.some((section) => section.id === activeSection)) return activeSection
        return sections[0]?.id || 'overview'
    }, [activeSection, sections])

    const sectionMeta = useMemo(
        () => sections.find((section) => section.id === safeActiveSection) || sections[0],
        [safeActiveSection, sections]
    )

    // Land at the top of each newly selected section. Which element actually
    // scrolls depends on the layout — the Navigation chrome owns it in the
    // top-bar, two-level, and mobile variants, while this view's own
    // container scrolls too — so reset every element carrying the
    // `data-content-scroll` marker, the same selector App.jsx uses when the
    // whole view changes.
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
