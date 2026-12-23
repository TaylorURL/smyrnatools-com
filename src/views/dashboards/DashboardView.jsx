import React, { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'

import DashboardAlertsPanel from '../../components/dashboards/DashboardAlertsPanel'
import DashboardHeader from '../../components/dashboards/DashboardHeader'
import DashboardPeopleSection from '../../components/dashboards/DashboardPeopleSection'
import DashboardPodcastPanel from '../../components/dashboards/DashboardPodcastPanel'
import DashboardRecord from '../../components/dashboards/DashboardRecord'
import EmbeddedViewModal from '../../components/dashboards/EmbeddedViewModal'
import PlantBoard from '../../components/dashboards/PlantBoard'
import Notice from '../../components/layout/Notice'
import StaleNotesPrompt from '../../components/notes/StaleNotesPrompt'
import PlantDropdownModal from '../../components/plants/PlantDropdownModal'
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
import { lastShopMoves, tallyPlants } from '../../utils/dashboards/PlantBoardUtility'

/** The dashboard: a board with a row per plant, then the region's alerts, its people and the podcast. */
export default function DashboardView() {
    const { preferences } = usePreferences()
    const isMobile = useIsMobile()
    /* The status the operators list opens on, or null while it is closed. */
    const [operatorStatus, setOperatorStatus] = useState(null)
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
    const { fetchIssueCommentCounts } = useIssueCommentCounts({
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
        allMixersRef,
        allOperatorsFullRef,
        allTractorsRef,
        createFilterFn: activeCreateFilterFn,
        dataReady,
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
    // The assets live in refs; `stats` changes each time they or the plants in scope do.
    const boardPlants = useMemo(
        () =>
            tallyPlants({
                assets: {
                    equipment: allEquipmentRef.current,
                    mixers: allMixersRef.current,
                    pickups: allPickupsRef.current,
                    tractors: allTractorsRef.current,
                    trailers: allTrailersRef.current
                },
                consider: activeCreateFilterFn(activePlantSetRef.current),
                counts: countsRef.current,
                isAggregate,
                operators: allOperatorsRef.current,
                plants: selectedRegion?.type === 'Office' ? allPlants : regionPlants
            }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [stats]
    )
    const shopMoves = useMemo(
        () => lastShopMoves(historyRecordsRef.current),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [historyLoaded, stats]
    )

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

    const closeRecord = () => {
        setOpenRecord(null)
        setRefreshKey((key) => key + 1)
        fetchIssueCommentCounts()
    }

    return (
        <div className="text-text-primary bg-bg-secondary flex flex-col overflow-hidden absolute inset-0">
            <div className="flex min-h-0 flex-1 flex-col" inert={openRecord !== null}>
                <DashboardHeader
                    heroRegionSub={heroRegionSub}
                    isLoading={showSkeleton}
                    regionDisplayName={regionDisplayName}
                />
                <div className="min-h-0 flex-1 overflow-y-auto">
                    <div className="flex w-full flex-col gap-4 px-4 pb-6 pt-3 md:px-6">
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
                        <PlantBoard
                            isLoading={showSkeleton}
                            onOpenRecord={setOpenRecord}
                            plants={boardPlants}
                            shopMoves={shopMoves}
                            actions={
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setPlantModalOpen(true)}
                                        className="btn-secondary"
                                        aria-label="Plants, filter dashboard by plant"
                                    >
                                        <i className="fas fa-sliders text-[12px]" aria-hidden="true" />
                                        <span>Plants</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onRefresh}
                                        disabled={refreshing}
                                        className="btn-secondary w-9 justify-center px-0"
                                        title="Refresh"
                                        aria-label="Refresh dashboard data"
                                    >
                                        <i
                                            className={`fas fa-arrows-rotate text-[12px] ${refreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
                                            aria-hidden="true"
                                        />
                                    </button>
                                </>
                            }
                        />
                        {!showSkeleton && (
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
                                <div className="flex min-w-0 flex-col gap-4">
                                    <DashboardAlertsPanel
                                        onOpenOperators={setOperatorStatus}
                                        plantNotifications={plantNotifications}
                                    />
                                    <DashboardPeopleSection
                                        isAggregate={isAggregate}
                                        managerStats={managerStats}
                                        operators={stats.operators}
                                    />
                                </div>
                                {/* The podcast is desktop-only: the player and episode list take
                                    more height than a phone can spare. */}
                                {!isMobile && <DashboardPodcastPanel />}
                            </div>
                        )}
                    </div>
                </div>
            </div>
            {openRecord && (
                <DashboardRecord
                    fleet={openRecord.fleet}
                    id={openRecord.id}
                    onClose={closeRecord}
                    statusChangedAt={openRecord.since}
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
            {operatorStatus && (
                <EmbeddedViewModal
                    embeddedView="operators"
                    embeddedViewProps={{ initialStatusFilter: operatorStatus }}
                    onClose={() => setOperatorStatus(null)}
                />
            )}
        </div>
    )
}
