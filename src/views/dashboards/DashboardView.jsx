import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'

import DashboardHeader from '../../components/dashboards/DashboardHeader'
import DashboardPlantIndex from '../../components/dashboards/DashboardPlantIndex'
import DashboardPodcastPanel from '../../components/dashboards/DashboardPodcastPanel'
import DashboardRecord from '../../components/dashboards/DashboardRecord'
import { PlantIndexSkeleton, TotalsSkeleton, WorkQueueSkeleton } from '../../components/dashboards/DashboardSkeleton'
import DashboardTotals from '../../components/dashboards/DashboardTotals'
import DashboardWorkQueue from '../../components/dashboards/DashboardWorkQueue'
import EmbeddedViewModal from '../../components/dashboards/EmbeddedViewModal'
import Notice from '../../components/layout/Notice'
import StaleNotesPrompt from '../../components/notes/StaleNotesPrompt'
import PlantDropdownModal from '../../components/plants/PlantDropdownModal'
import { useDashboardAssets } from '../../hooks/dashboards/useDashboardAssets'
import { useDashboardInit } from '../../hooks/dashboards/useDashboardInit'
import { useDashboardManagers } from '../../hooks/dashboards/useDashboardManagers'
import { useDashboardStats } from '../../hooks/dashboards/useDashboardStats'
import { useIssueCommentCounts } from '../../hooks/dashboards/useIssueCommentCounts'
import { usePlantFilter } from '../../hooks/dashboards/usePlantFilter'
import { useWorkQueue } from '../../hooks/dashboards/useWorkQueue'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import { useStaleNotes } from '../../hooks/notes/useStaleNotes'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { PlantService } from '../../services/plants/PlantService'
import { lazyWithRecovery } from '../../utils/network/ChunkRecoveryUtility'

const DashboardVerify = lazyWithRecovery(() => import('./DashboardVerify'))

const toPlantRow = (plant) => ({
    code: String(plant.plantCode || plant.plant_code || '').trim(),
    name: plant.plantName || plant.plant_name || ''
})

/** The dashboard: a line of totals, then the work queue beside the plants it covers, and the podcast
 *  at the foot. A row of the queue opens its record, or the verify dialog, over the page. */
export default function DashboardView() {
    const { preferences } = usePreferences()
    const isMobile = useIsMobile()
    const [operatorListStatus, setOperatorListStatus] = useState('')
    const [openRow, setOpenRow] = useState(null)
    const [verifyRow, setVerifyRow] = useState(null)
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
    const selectedRegion = PlantService.getRegionByCode(dashboardRegionCode)
    const isAggregate = selectedRegion?.type === 'Aggregate'
    const queue = useWorkQueue({
        createFilterFn: activeCreateFilterFn,
        dataReady,
        isAggregate,
        pendingStartOperators,
        plantSetRef: activePlantSetRef,
        recordRefs: {
            equipment: allEquipmentRef,
            mixers: allMixersRef,
            operators: allOperatorsFullRef,
            pickups: allPickupsRef,
            tractors: allTractorsRef,
            trailers: allTrailersRef
        },
        stats,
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

    // Home Office has no plants of its own, so it lists every plant.
    const scopePlants = selectedRegion?.type === 'Office' ? allPlants : regionPlants
    const indexPlants = scopePlants.map(toPlantRow).filter((plant) => plant.code)
    const plantNames = Object.fromEntries(allPlants.map(toPlantRow).map(({ code, name }) => [code, name]))

    return (
        <div className="text-text-primary bg-bg-secondary flex flex-col overflow-hidden absolute inset-0">
            <DashboardHeader
                heroRegionSub={heroRegionSub}
                isLoading={showSkeleton}
                isMobile={isMobile}
                onPlantFilterClick={() => setPlantModalOpen(true)}
                onRefresh={onRefresh}
                refreshing={refreshing}
                regionDisplayName={regionDisplayName}
            />
            <div className="flex-1 overflow-y-auto min-h-0">
                <div className="flex w-full flex-col gap-4 px-4 pb-6 [container-type:inline-size] md:px-6">
                    {showSkeleton ? (
                        <TotalsSkeleton />
                    ) : (
                        <DashboardTotals isAggregate={isAggregate} managerStats={managerStats} stats={stats} />
                    )}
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
                    <div
                        className={`grid grid-cols-1 items-start gap-4 ${indexPlants.length === 1 ? '' : '[@container(min-width:960px)]:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]'}`}
                        aria-busy={showSkeleton}
                    >
                        {showSkeleton ? (
                            <>
                                <WorkQueueSkeleton />
                                <PlantIndexSkeleton />
                            </>
                        ) : (
                            <>
                                <DashboardWorkQueue
                                    groups={queue.groups}
                                    onOpen={(row, action) => (action === 'Verify' ? setVerifyRow : setOpenRow)(row)}
                                    onOpenList={setOperatorListStatus}
                                    plantNames={plantNames}
                                    shopOverSpare={queue.shopOverSpare}
                                />
                                {indexPlants.length > 1 && (
                                    <DashboardPlantIndex
                                        isAggregate={isAggregate}
                                        onSelect={setDashboardPlant}
                                        plants={indexPlants}
                                        runningByPlant={queue.runningByPlant}
                                        selectedPlant={dashboardPlant}
                                    />
                                )}
                            </>
                        )}
                    </div>
                    {/* The player and its episode list take more height than a phone can spare. */}
                    {!isMobile && <DashboardPodcastPanel />}
                </div>
            </div>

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
            {operatorListStatus && (
                <EmbeddedViewModal
                    embeddedView="operators"
                    embeddedViewProps={{ initialStatusFilter: operatorListStatus }}
                    onClose={() => setOperatorListStatus('')}
                />
            )}
            {verifyRow && (
                <Suspense fallback={null}>
                    <DashboardVerify
                        id={verifyRow.id}
                        name={verifyRow.name}
                        type={verifyRow.type}
                        onClose={() => {
                            setVerifyRow(null)
                            setRefreshKey((v) => v + 1)
                        }}
                    />
                </Suspense>
            )}
            {openRow && (
                <DashboardRecord
                    id={openRow.id}
                    statusChangedAt={openRow.statusChangedAt}
                    type={openRow.type}
                    onClose={() => {
                        setOpenRow(null)
                        setRefreshKey((v) => v + 1)
                    }}
                />
            )}
        </div>
    )
}
