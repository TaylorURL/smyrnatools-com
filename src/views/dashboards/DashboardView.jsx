import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'

import DashboardAlertsPanel from '../../components/dashboards/DashboardAlertsPanel'
import DashboardHeader from '../../components/dashboards/DashboardHeader'
import DashboardPeopleSection from '../../components/dashboards/DashboardPeopleSection'
import DashboardPodcastPanel from '../../components/dashboards/DashboardPodcastPanel'
import EmbeddedViewModal from '../../components/dashboards/EmbeddedViewModal'
import Notice from '../../components/layout/Notice'
import StaleNotesPrompt from '../../components/notes/StaleNotesPrompt'
import PlantDropdownModal from '../../components/plants/PlantDropdownModal'
import { fleetKeysFor } from '../../constants/yards/YardBoardConstants'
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
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { PlantService } from '../../services/plants/PlantService'
import YardBoardUtility from '../../utils/yards/YardBoardUtility'
import DashboardFleetPanel from './parts/DashboardFleetPanel'
import DashboardNewOperators from './parts/DashboardNewOperators'
import DashboardYard from './parts/DashboardYard'
import DashboardYardSkeleton from './parts/DashboardYardSkeleton'

/** The dashboard: the yard board with every truck at its plant, then the fleet's counts, new
 *  operators, alerts, people and the podcast. A truck's record opens over the page, which keeps its place underneath. */
export default function DashboardView() {
    const { preferences } = usePreferences()
    const isMobile = useIsMobile()
    const [embeddedView, setEmbeddedView] = useState(null)
    const [embeddedViewSearch, setEmbeddedViewSearch] = useState('')
    /* Props for the embedded view, so an alert can open a list already filtered. */
    const [embeddedViewProps, setEmbeddedViewProps] = useState(null)
    const [openRecord, setOpenRecord] = useState(null)
    const [, startTransition] = useTransition()
    const filterTimeoutRef = useRef(null)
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
    const {
        allOperatorsFullRef,
        dataReady,
        error,
        fullAssetsRef,
        loading,
        pendingStartOperators,
        replaceAssets,
        trainingOperators
    } = useDashboardAssets({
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
        allPickupsRef,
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
    }, [stats.fleetTotal, loading, fetchIssueCommentCounts, refreshKey])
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
        // Office region, district and plant picks get the same label style as normal regions.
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

    // `stats` is new each time the plant scope or the assets behind the refs change.
    const inScope = useMemo(
        () => activeCreateFilterFn(new Set(activePlantSetRef.current)),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [activeCreateFilterFn, stats]
    )
    const boardPlants = useMemo(() => YardBoardUtility.toPlantList(allPlants), [allPlants])
    const boardOperators = useMemo(
        () => (allOperatorsFullRef.current.length ? allOperatorsFullRef.current : allOperatorsRef.current),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [stats]
    )
    const slimRefs = useMemo(
        () => ({
            equipment: allEquipmentRef,
            mixers: allMixersRef,
            pickups: allPickupsRef,
            tractors: allTractorsRef,
            trailers: allTrailersRef
        }),
        [allEquipmentRef, allMixersRef, allPickupsRef, allTractorsRef, allTrailersRef]
    )
    const RecordView = openRecord?.config.DetailView
    const closeRecord = () => {
        setOpenRecord(null)
        setRefreshKey((v) => v + 1)
    }

    return (
        <div className="absolute inset-0 text-text-primary">
            <div className="absolute inset-0 flex flex-col overflow-hidden bg-bg-secondary" inert={Boolean(openRecord)}>
                <div className="min-h-0 flex-1 overflow-y-auto">
                    <DashboardHeader
                        heroRegionSub={heroRegionSub}
                        isLoading={showSkeleton}
                        isMobile={isMobile}
                        onPlantFilterClick={() => setPlantModalOpen(true)}
                        onRefresh={onRefresh}
                        onShowAllPlants={dashboardPlant ? () => setDashboardPlant('') : undefined}
                        refreshing={refreshing}
                        regionDisplayName={regionDisplayName}
                    />
                    <div className="flex w-full flex-col gap-4 px-4 pb-6 md:px-6" aria-busy={showSkeleton}>
                        {error && (
                            <Notice
                                tone="danger"
                                role="alert"
                                action={
                                    <button
                                        type="button"
                                        onClick={() => setRefreshKey((v) => v + 1)}
                                        className="btn-secondary"
                                    >
                                        Retry
                                    </button>
                                }
                            >
                                {error}
                            </Notice>
                        )}
                        {showSkeleton ? (
                            <DashboardYardSkeleton />
                        ) : (
                            <DashboardYard
                                assetIssueDetails={assetIssueDetails}
                                countsRef={countsRef}
                                fullAssetsRef={fullAssetsRef}
                                historyLoaded={historyLoaded}
                                historyRecordsRef={historyRecordsRef}
                                inScope={inScope}
                                isAggregate={isAggregate}
                                onAssetVerified={replaceAssets}
                                onNotesChanged={fetchIssueCommentCounts}
                                onOpenPlant={setDashboardPlant}
                                onOpenRecord={setOpenRecord}
                                operators={boardOperators}
                                plants={boardPlants}
                                slimRefs={slimRefs}
                                stats={stats}
                            />
                        )}
                        <div className="[container-type:inline-size]">
                            <div className="grid grid-cols-1 items-start gap-4 [@container_(min-width:880px)_and_(max-width:1119.98px)]:grid-cols-2 [@container(min-width:1120px)]:grid-cols-3">
                                {!showSkeleton && (
                                    <>
                                        <div className="flex min-w-0 flex-col gap-4 self-stretch">
                                            <DashboardFleetPanel fleetKeys={fleetKeysFor(isAggregate)} stats={stats} />
                                            <div className="min-w-0 lg:relative lg:min-h-[320px] lg:flex-1">
                                                <DashboardNewOperators
                                                    onOpen={(name) => {
                                                        setEmbeddedView('operators')
                                                        setEmbeddedViewSearch(name)
                                                        setEmbeddedViewProps(null)
                                                    }}
                                                    pending={plantNotifications.pendingOperators}
                                                    training={plantNotifications.trainingOperators}
                                                />
                                            </div>
                                        </div>
                                        <div className="flex min-w-0 flex-col gap-4">
                                            <DashboardAlertsPanel
                                                plantNotifications={plantNotifications}
                                                setEmbeddedView={setEmbeddedView}
                                                setEmbeddedViewProps={setEmbeddedViewProps}
                                                setEmbeddedViewSearch={setEmbeddedViewSearch}
                                            />
                                            <DashboardPeopleSection
                                                isAggregate={isAggregate}
                                                managerStats={managerStats}
                                                operatorStats={stats.operators}
                                            />
                                        </div>
                                    </>
                                )}
                                {/* The podcast is desktop-only: the player and episode list take
                                more height than a phone can spare. */}
                                {!isMobile && (
                                    <div className="min-w-0 self-stretch [@container_(min-width:880px)_and_(max-width:1119.98px)]:col-span-2 [@container(min-width:1120px)]:col-span-1">
                                        <DashboardPodcastPanel />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {openRecord && (
                <RecordView
                    {...{ [openRecord.config.detailIdProp]: openRecord.id }}
                    onClose={closeRecord}
                    onSaved={closeRecord}
                />
            )}

            <PlantDropdownModal
                isOpen={plantModalOpen}
                onClose={() => setPlantModalOpen(false)}
                onSelect={(plantCode) => setDashboardPlant(plantCode === 'All' ? '' : plantCode)}
                // Home Office has no plants, so it lists every plant plus regions to pick from.
                // Other regions list only their own plants and districts.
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
                    embeddedView={embeddedView}
                    embeddedViewProps={embeddedViewProps}
                    embeddedViewSearch={embeddedViewSearch}
                    onClose={() => {
                        setEmbeddedView(null)
                        setEmbeddedViewSearch('')
                        setEmbeddedViewProps(null)
                        setRefreshKey((v) => v + 1)
                    }}
                />
            )}
        </div>
    )
}
