import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'

import DashboardAlertsPanel from '../../components/dashboards/DashboardAlertsPanel'
import { DashboardAtAGlance } from '../../components/dashboards/DashboardAtAGlance'
import DashboardHeader from '../../components/dashboards/DashboardHeader'
import DashboardPeopleSection from '../../components/dashboards/DashboardPeopleSection'
import DashboardPodcastPanel from '../../components/dashboards/DashboardPodcastPanel'
import DashboardSkeleton from '../../components/dashboards/DashboardSkeleton'
import EmbeddedViewModal from '../../components/dashboards/EmbeddedViewModal'
import FleetOverviewSection from '../../components/dashboards/FleetOverviewSection'
import StaleNotesPrompt from '../../components/notes/StaleNotesPrompt'
import PlantDropdownModal from '../../components/plants/PlantDropdownModal'
import { usePreferences } from '../../context/preferences/PreferencesContext'
import { useAnimatedStats } from '../../hooks/dashboards/useAnimatedStats'
import { useDashboardAssets } from '../../hooks/dashboards/useDashboardAssets'
import { useDashboardInit } from '../../hooks/dashboards/useDashboardInit'
import { useDashboardManagers } from '../../hooks/dashboards/useDashboardManagers'
import { useDashboardStats } from '../../hooks/dashboards/useDashboardStats'
import { useDateFilter } from '../../hooks/dashboards/useDateFilter'
import { useIssueCommentCounts } from '../../hooks/dashboards/useIssueCommentCounts'
import { usePlantFilter } from '../../hooks/dashboards/usePlantFilter'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import { useStatusHistory } from '../../hooks/histories/useStatusHistory'
import { useStaleNotes } from '../../hooks/notes/useStaleNotes'
import { usePlantNotifications } from '../../hooks/plants/usePlantNotifications'
import { useAccentColor } from '../../hooks/themes/useAccentColor'
import { PlantService } from '../../services/plants/PlantService'

/**
 * The dashboard: alerts, the fleet table and the people table down the
 * middle, the podcast panel on the left and the snapshot rail on the right.
 * Both flanking columns are desktop-only, so on a phone the centre column is
 * the whole page.
 */
export default function DashboardView() {
    const { preferences } = usePreferences()
    const accentColor = useAccentColor()
    const isMobile = useIsMobile()
    const [embeddedView, setEmbeddedView] = useState(null)
    const [embeddedViewSearch, setEmbeddedViewSearch] = useState('')
    /* Spread onto the embedded view, so an alert that opens a list can hand
     * it the filter matching what the alert was about and the list opens on
     * that subset rather than on everything. */
    const [embeddedViewProps, setEmbeddedViewProps] = useState(null)
    const [, startTransition] = useTransition()
    const filterTimeoutRef = useRef(null)
    const scrollContainerRef = useRef(null)
    const { plantSetRef } = usePlantFilter('', '', [], [])
    const {
        allPlants,
        allPlantsCount,
        dashboardPlant,
        dashboardRegionCode,
        dashboardRegionName,
        hasAllRegionsPermission,
        onRefresh,
        permittedRegions,
        plantModalOpen,
        refreshing,
        regionGroups,
        regionPlants,
        regionPlantsLoaded,
        setDashboardPlant,
        setPlantModalOpen,
        setRefreshKey,
        totalAggregateLocations,
        totalPlantsExcludingAggregate,
        totalRegionsExcludingOffice,
        userAdditionalPlants,
        userPlantCode,
        refreshKey
    } = useDashboardInit({ plantSetRef, preferences })
    const myPlantCodesSet = useMemo(() => {
        if (!userPlantCode && !userAdditionalPlants.length) return null
        const codes = new Set()
        if (userPlantCode) codes.add(userPlantCode)
        userAdditionalPlants.forEach((code) => codes.add(code))
        return codes
    }, [userPlantCode, userAdditionalPlants])
    const plantFilter = usePlantFilter(
        dashboardRegionCode,
        dashboardPlant,
        regionPlants,
        allPlants,
        myPlantCodesSet,
        regionGroups
    )
    const {
        createFilterFn: activeCreateFilterFn,
        plantSetRef: activePlantSetRef,
        updatePlantSet: activeUpdatePlantSet
    } = plantFilter
    const {
        allEquipmentRef,
        allMixersRef,
        allOperatorsRef,
        allPickupsRef,
        allTractorsRef,
        allTrailersRef,
        computeStats,
        countsRef,
        stats
    } = useDashboardStats({
        createFilterFn: activeCreateFilterFn,
        dashboardRegionCode,
        updatePlantSet: activeUpdatePlantSet
    })
    const { allOperatorsFullRef, dataReady, error, loading, pendingStartOperators, trainingOperators } =
        useDashboardAssets({
            allEquipmentRef,
            allMixersRef,
            allOperatorsRef,
            allPickupsRef,
            allTractorsRef,
            allTrailersRef,
            computeStats,
            refreshKey
        })
    const { assetIssueDetails, fetchIssueCommentCounts } = useIssueCommentCounts({
        allEquipmentRef,
        allMixersRef,
        allTractorsRef,
        allTrailersRef,
        computeStats,
        countsRef
    })
    const { historyEndDate, historyStartDate, setHistoryEndDate, setHistoryStartDate, setOldestHistoryDate } =
        useDateFilter()
    const { historyLoaded, historyRecordsRef } = useStatusHistory({
        allEquipmentRef,
        allMixersRef,
        allPickupsRef,
        allTractorsRef,
        allTrailersRef,
        createFilterFn: activeCreateFilterFn,
        dashboardRegionCode,
        dataReady,
        historyEndDate,
        historyStartDate,
        loading,
        refreshKey,
        setHistoryEndDate,
        setHistoryStartDate,
        setOldestHistoryDate,
        updatePlantSet: activeUpdatePlantSet
    })
    const { plantNotifications } = usePlantNotifications({
        allEquipmentRef,
        allMixersRef,
        allOperatorsFullRef,
        allTractorsRef,
        allTrailersRef,
        assetIssueDetails,
        createFilterFn: activeCreateFilterFn,
        dataReady,
        historyLoaded,
        historyRecordsRef,
        pendingStartOperators,
        plantSetRef: activePlantSetRef,
        trainingOperators
    })
    const displayStats = useAnimatedStats(stats, regionPlantsLoaded, dashboardRegionCode)
    const staleNotes = useStaleNotes({
        dataReady,
        plantCodes: myPlantCodesSet,
        recordRefs: {
            equipment: allEquipmentRef,
            mixers: allMixersRef,
            operators: allOperatorsFullRef,
            pickups: allPickupsRef,
            tractors: allTractorsRef,
            trailers: allTrailersRef
        }
    })

    // Debounce stat recomputation (30ms) to batch rapid plant/region filter changes.
    const applyFilters = useCallback(() => {
        if (loading) {
            computeStats()
            return
        }
        if (filterTimeoutRef.current) clearTimeout(filterTimeoutRef.current)
        filterTimeoutRef.current = setTimeout(() => startTransition(() => computeStats()), 30)
    }, [computeStats, loading])
    useEffect(
        () => () => {
            if (filterTimeoutRef.current) clearTimeout(filterTimeoutRef.current)
        },
        []
    )
    useEffect(() => {
        applyFilters()
    }, [dashboardPlant, regionPlants, applyFilters])
    useEffect(() => {
        if (!loading) fetchIssueCommentCounts()
    }, [stats.fleetTotal, loading, fetchIssueCommentCounts])
    const selectedRegion = PlantService.getRegionByCode(dashboardRegionCode)
    const isAggregate = selectedRegion?.type === 'Aggregate'
    const showSkeleton = !dataReady

    const activePlantSet = useMemo(() => {
        const set = activePlantSetRef.current
        if (!set || set.size === 0) return null
        return new Set(set)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dashboardPlant, dashboardRegionCode, stats.fleetTotal])
    const managerStats = useDashboardManagers({ plantSet: activePlantSet })

    const regionDisplayName = (() => {
        if (selectedRegion?.type === 'Office') return 'Home Office'
        return dashboardRegionCode
            ? dashboardRegionName || dashboardRegionCode
            : hasAllRegionsPermission
              ? 'All Regions'
              : permittedRegions[0]?.regionName || 'Region'
    })()
    const heroRegionSub = (() => {
        const isOffice = selectedRegion?.type === 'Office'
        // Office-mode REGION/DISTRICT/plant drill-downs share a label
        // shape with the regular regions so the header reads identically
        // regardless of which scope the user picked.
        if (dashboardPlant?.startsWith('REGION:')) {
            const code = dashboardPlant.slice(7)
            const group = (regionGroups || []).find((g) => g.code === code)
            const count = group?.plantCodes?.length || 0
            const label = group?.type === 'Aggregate' ? 'Aggregate Location' : 'Concrete Plant'
            return `${group?.name || code} · ${count} ${label}${count !== 1 ? 's' : ''}`
        }
        if (isOffice && !dashboardPlant) {
            return `${totalRegionsExcludingOffice} Region${totalRegionsExcludingOffice !== 1 ? 's' : ''}, ${totalPlantsExcludingAggregate} Concrete Plant${totalPlantsExcludingAggregate !== 1 ? 's' : ''}, ${totalAggregateLocations} Aggregate Location${totalAggregateLocations !== 1 ? 's' : ''}`
        }
        const plantLabel = isAggregate ? 'Aggregate Location' : 'Concrete Plant'
        if (dashboardPlant === 'MY_PLANTS') return 'My Plants'
        if (dashboardPlant?.startsWith('DISTRICT:')) return dashboardPlant.slice(9)
        return dashboardPlant
            ? `${plantLabel} ${dashboardPlant}`
            : dashboardRegionCode
              ? `${regionPlants.length} ${plantLabel}${regionPlants.length !== 1 ? 's' : ''}`
              : `${allPlantsCount} ${plantLabel}${allPlantsCount !== 1 ? 's' : ''}`
    })()

    const alertCount =
        (plantNotifications.longTermShopAssets?.length || 0) +
        (plantNotifications.shopIssue ? 1 : 0) +
        (plantNotifications.unassignedOperators?.length > 0 ? 1 : 0) +
        (plantNotifications.pendingOperators?.length > 0 ? 1 : 0) +
        (plantNotifications.trainingOperators?.length > 0 ? 1 : 0)
    const openIssues =
        (stats.mixers?.issues || 0) +
        (stats.tractors?.issues || 0) +
        (stats.trailers?.issues || 0) +
        (stats.equipment?.issues || 0)

    return (
        <div className="dashboard-full-width global-flush-top flush-top text-text-primary bg-bg-secondary flex flex-col overflow-hidden absolute inset-0">
            <DashboardHeader
                accentColor={accentColor}
                heroRegionSub={heroRegionSub}
                isLoading={showSkeleton}
                isMobile={isMobile}
                onPlantFilterClick={() => setPlantModalOpen(true)}
                onRefresh={onRefresh}
                refreshing={refreshing}
                regionDisplayName={regionDisplayName}
            />
            <div ref={scrollContainerRef} className="flex-1 overflow-y-auto min-h-0">
                <div className="flex w-full flex-col gap-6 px-4 pb-10 sm:px-6 lg:px-8">
                    <DashboardAtAGlance
                        alertCount={alertCount}
                        displayStats={displayStats}
                        loading={showSkeleton}
                        openIssues={openIssues}
                    />
                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
                        <main className="flex min-w-0 flex-col gap-6">
                            {error && (
                                <div
                                    role="alert"
                                    className="flex items-center justify-between rounded-md text-text-primary px-4 py-3 bg-status-danger/5 border border-status-danger/30 animate-fade-in-fast"
                                >
                                    <span className="text-[13px] font-semibold">{error}</span>
                                    <button
                                        type="button"
                                        onClick={() => setRefreshKey((v) => v + 1)}
                                        className="bg-transparent border-none text-text-primary cursor-pointer font-semibold text-[12px] px-2 py-1 rounded-md transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
                                    >
                                        Retry
                                    </button>
                                </div>
                            )}
                            {showSkeleton ? (
                                <DashboardSkeleton isMobile={isMobile} />
                            ) : (
                                <>
                                    <DashboardAlertsPanel
                                        plantNotifications={plantNotifications}
                                        setEmbeddedView={setEmbeddedView}
                                        setEmbeddedViewProps={setEmbeddedViewProps}
                                        setEmbeddedViewSearch={setEmbeddedViewSearch}
                                    />
                                    <FleetOverviewSection
                                        accentColor={accentColor}
                                        displayStats={displayStats}
                                        isAggregate={isAggregate}
                                        selectedRegion={selectedRegion}
                                        stats={stats}
                                    />
                                    <DashboardPeopleSection
                                        accentColor={accentColor}
                                        displayStats={displayStats}
                                        isAggregate={isAggregate}
                                        managerStats={managerStats}
                                    />
                                </>
                            )}
                        </main>
                        {/* The podcast is desktop-only: the player and episode list take
                            more height than a phone can spare. */}
                        {!isMobile && <DashboardPodcastPanel />}
                    </div>
                </div>
            </div>

            <PlantDropdownModal
                isOpen={plantModalOpen}
                onClose={() => setPlantModalOpen(false)}
                onSelect={(plantCode) => setDashboardPlant(plantCode === 'All' ? '' : plantCode)}
                // Home Office can't filter by its own plants (there are none) —
                // surface every plant in the org plus a regions section so the
                // dispatcher can scope by region → district → plant from a
                // single modal. Regular regions keep showing just their own
                // plants and districts.
                plants={selectedRegion?.type === 'Office' ? allPlants : regionPlants}
                regionGroups={selectedRegion?.type === 'Office' ? regionGroups : []}
                showAllPlants={true}
                showMyPlants={false}
                selectedPlantCode={dashboardPlant || ''}
                userPlantCode={userPlantCode}
            />
            <StaleNotesPrompt
                notes={staleNotes.notes}
                onChanged={fetchIssueCommentCounts}
                onDismiss={staleNotes.dismiss}
                onKeep={staleNotes.keep}
                onRemove={staleNotes.remove}
            />
            {embeddedView && (
                <EmbeddedViewModal
                    accentColor={accentColor}
                    embeddedView={embeddedView}
                    embeddedViewProps={embeddedViewProps}
                    embeddedViewSearch={embeddedViewSearch}
                    onClose={() => {
                        setEmbeddedView(null)
                        setEmbeddedViewSearch('')
                        setEmbeddedViewProps(null)
                    }}
                />
            )}
        </div>
    )
}
