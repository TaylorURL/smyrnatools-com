import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import AssetListSkeleton from '../../components/assets/AssetListSkeleton'
import EmbeddedViewModal from '../../components/dashboards/EmbeddedViewModal'
import { SIDE_PANEL_MIN_WIDTH } from '../../constants/sections/TopSectionConstants'
import useAssetCounts from '../../hooks/assets/useAssetCounts'
import useAssetData from '../../hooks/assets/useAssetData'
import useAssetFilteredResult from '../../hooks/assets/useAssetFilteredResult'
import useAssetFilters, { isPhoneViewport } from '../../hooks/assets/useAssetFilters'
import useAssetVerification from '../../hooks/assets/useAssetVerification'
import useIsWideViewport from '../../hooks/devices/useIsWideViewport'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { exportAssetDataSheet } from '../../services/exports/AssetDataExportService'
import { exportAssetIssuesSheet } from '../../services/exports/AssetIssuesExportService'
import { PlantService } from '../../services/plants/PlantService'
import { UserService } from '../../services/users/UserService'
import { getAssetExportColumns } from './configs/AssetExportColumnsConfig'
import AssetListRow from './parts/AssetListRow'
import AssetMainContent from './parts/AssetMainContent'
import AssetModals from './parts/AssetModals'
import AssetSidePanel from './parts/AssetSidePanel'
import AssetSplitView from './parts/AssetSplitView'
import AssetTopSection from './parts/AssetTopSection'

/** The list and grid for every asset type; differences come from the config. A type with quick
 *  filters lists its records beside the open one. On wide screens the table opens comments and
 *  issues in a side panel. `leaveRecordRef` saves the record beside the list before it is left. */
function AssetView({
    config,
    title,
    onSelectItem,
    setSelectedView: _setSelectedView,
    leaveRecordRef,
    embedded = false,
    hideSectionTitle = false,
    initialSearch = '',
    exactMatch = false
}) {
    const prefsContext = usePreferences()
    const { preferences } = prefsContext
    const pageTitle = title || config.pluralLabel
    const modalsRef = useRef(null)

    const fp = config.filterPersistence
    const updateFilter = fp ? prefsContext[fp.updateFnKey] : null
    const updateFilterRef = useRef(updateFilter)
    updateFilterRef.current = updateFilter
    const resetFilters = fp ? prefsContext[fp.resetFnKey] : null
    const savedFilters = fp ? preferences[fp.filterKey] : null
    const saveLastViewedFilters = prefsContext.saveLastViewedFilters

    const [userPlantCode, setUserPlantCode] = useState('')
    useEffect(() => {
        let cancelled = false
        UserService.getMyPlant()
            .then((plantCode) => {
                if (!cancelled) setUserPlantCode(plantCode || '')
            })
            .catch(() => {
                if (!cancelled) setUserPlantCode('')
            })
        return () => {
            cancelled = true
        }
    }, [])

    const filters = useAssetFilters({
        config,
        embedded,
        initialSearch,
        preferences,
        savedFilters,
        updateFilterRef
    })

    const data = useAssetData({
        config,
        onResetSelectedPlant: () => filters.setSelectedPlant(''),
        preferences,
        searchText: filters.searchText,
        selectedPlant: filters.selectedPlant,
        updateFilterRef
    })

    const { districtPlantCodes, filteredResult } = useAssetFilteredResult({ config, data, exactMatch, filters })

    const [selectedId, setSelectedId] = useState(null)
    const [showAddSheet, setShowAddSheet] = useState(false)
    const [isExportingIssues, setIsExportingIssues] = useState(false)
    const [isExportingData, setIsExportingData] = useState(false)
    const [embeddedModal, setEmbeddedModal] = useState(null)

    const isWideViewport = useIsWideViewport(SIDE_PANEL_MIN_WIDTH)
    const [sidePanel, setSidePanel] = useState(null)
    const isSplitView = Boolean(config.quickFilters) && filters.viewMode === 'list'
    const useSidePanel = !embedded && !isSplitView && filters.viewMode !== 'grid' && isWideViewport
    const sidePanelDelegate = useSidePanel ? setSidePanel : null

    useEffect(() => {
        if (!useSidePanel && sidePanel) setSidePanel(null)
    }, [useSidePanel, sidePanel])

    const verification = useAssetVerification({
        allItems: data.allItems,
        config,
        items: data.items,
        setAllItems: data.setAllItems,
        setItems: data.setItems
    })

    // Restores saved filters. Runs on `preferences` only, so it can't wipe filters being edited.
    useEffect(() => {
        if (embedded || !savedFilters) return
        filters.setSearchText(savedFilters.searchText || '')
        filters.setSearchInput(savedFilters.searchText || '')
        filters.setSelectedPlant(savedFilters.selectedPlant || '')
        filters.setStatusFilter(savedFilters.statusFilter || '')
        if (savedFilters.freightFilter !== undefined) filters.setFreightFilter(savedFilters.freightFilter || '')
        if (savedFilters.equipmentTypeFilter !== undefined)
            filters.setExtraTypeFilter(savedFilters.equipmentTypeFilter || '')
        if (savedFilters.typeFilter !== undefined) filters.setExtraTypeFilter(savedFilters.typeFilter || '')

        if (isPhoneViewport()) return
        if (savedFilters.viewMode != null) filters.setViewMode(savedFilters.viewMode)
        else if (preferences.defaultViewMode != null) filters.setViewMode(preferences.defaultViewMode)
        else {
            const lastUsed = localStorage.getItem(config.viewModeStorageKey)
            if (lastUsed) filters.setViewMode(lastUsed)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [preferences])

    const handleSelectItem = useCallback(
        (itemId) => {
            const item = data.items.find((m) => m.id === itemId)
            if (!item) return
            saveLastViewedFilters?.()
            setSelectedId(config.selectsFullObject ? item : itemId)
            onSelectItem?.(itemId, item.statusChangedAt || item.createdAt)
        },
        [data.items, saveLastViewedFilters, onSelectItem, config.selectsFullObject]
    )

    const { activeCount, activeOperatorsCount, shopCount, spareCount, totalCount, unassignedActiveOperatorsCount } =
        useAssetCounts({ config, data, districtPlantCodes, filters })

    const canShowOperatorBadge =
        config.hasOperatorAssignment && data.itemsLoaded && data.operatorsLoaded && !data.isLoading
    const canShowAssetBadge = data.itemsLoaded && !data.isLoading && data.items?.length > 0

    const duplicates = useMemo(() => {
        const result = {}
        for (const check of config.duplicateChecks || []) {
            result[check.key] = check.compute(data.items)
        }
        return result
    }, [data.items, config.duplicateChecks])

    const filteredOperatorsForRecap = useMemo(() => {
        if (!config.recapConfig) return []
        return data.operators.filter((op) => {
            if (op.position !== config.recapConfig.operatorPosition) return false
            const opPlant = op.plantCode || op.assignedPlant || ''
            if (!filters.selectedPlant) {
                return (
                    !data.regionPlantCodes ||
                    data.regionPlantCodes.size === 0 ||
                    data.regionPlantCodes.has(String(opPlant).trim().toUpperCase())
                )
            }
            return String(opPlant) === String(filters.selectedPlant)
        })
    }, [data.operators, filters.selectedPlant, data.regionPlantCodes, config.recapConfig])

    const exportColumns = useMemo(() => getAssetExportColumns(config.key), [config.key])

    async function handleExportData() {
        if (!exportColumns) return
        setIsExportingData(true)
        try {
            await exportAssetDataSheet({
                assetType: config.exportConfig.assetType,
                columns: exportColumns,
                context: { operators: data.operators, plants: data.plants, tractors: data.tractors },
                pluralLabel: config.pluralLabel,
                rows: filteredResult.filtered
            })
        } catch (err) {
            console.error('Export data failed:', err)
        } finally {
            setIsExportingData(false)
        }
    }

    async function handleExportIssues() {
        setIsExportingIssues(true)
        try {
            await exportAssetIssuesSheet({
                assetType: config.exportConfig.assetType,
                assets: config.hasVinSearch ? data.allItems : data.items,
                identifierField: config.exportConfig.identifierField,
                plants: data.plants,
                service: config.service
            })
        } catch (err) {
            console.error('Export issues failed:', err)
        } finally {
            setIsExportingIssues(false)
        }
    }

    const renderRow = useCallback(
        (item, { onComment, onHistory, onIssue, onVerify }) => (
            <AssetListRow
                key={item.id}
                config={config}
                duplicates={duplicates}
                item={item}
                onComment={onComment}
                onHistory={onHistory}
                onIssue={onIssue}
                onOperatorComment={(op) => modalsRef.current?.openOperatorCommentModal(op)}
                onOperatorHistory={(op) => modalsRef.current?.openOperatorHistoryModal(op)}
                onSelect={handleSelectItem}
                onSendMessage={(item, identifier) => modalsRef.current?.openSendMessageModal(item, identifier)}
                onVerify={onVerify}
                operators={data.operators}
                plants={data.plants}
                tractors={data.tractors}
            />
        ),
        [config, duplicates, data.operators, data.plants, data.tractors, handleSelectItem]
    )

    function refetchAllItems() {
        data.setIsLoading(true)
        PlantService.getAllowedPlantCodes(preferences.selectedRegion?.code).then((codes) =>
            data.fetchAllItems(codes).finally(() => data.setIsLoading(false))
        )
    }

    function handleDetailSaved(updated) {
        if (updated?.id) {
            data.setItems((prev) => {
                const arr = prev.slice()
                const idx = arr.findIndex((p) => p.id === updated.id)
                if (idx >= 0) arr[idx] = { ...arr[idx], ...updated }
                else arr.unshift(updated)
                return arr
            })
        }
        setSelectedId(null)
        refetchAllItems()
    }

    function handleDetailClose() {
        setSelectedId(null)
        if (config.refetchOnDetailClose) refetchAllItems()
    }

    const { attachIsVerified } = config
    const { setAllItems, setItems } = data
    const handleItemChange = useCallback(
        (values) => {
            const update = (list) =>
                list.map((item) => {
                    if (item.id !== values.id) return item
                    const isNewStatus = values.status && values.status !== item.status
                    return attachIsVerified({
                        ...item,
                        ...values,
                        statusChangedAt: isNewStatus ? new Date().toISOString() : item.statusChangedAt
                    })
                })
            setItems(update)
            setAllItems(update)
        },
        [attachIsVerified, setAllItems, setItems]
    )

    async function handleViewModeChange(mode) {
        if ((await leaveRecordRef?.current?.()) !== false) filters.handleViewModeChange(mode)
    }

    const DetailView = config.DetailView
    const selectedIdValue = config.selectsFullObject ? selectedId?.id : selectedId

    const badge = canShowOperatorBadge
        ? `${totalCount} Total · ${activeOperatorsCount + unassignedActiveOperatorsCount} Active · ${spareCount} Spare · ${unassignedActiveOperatorsCount} Unassigned · ${shopCount} Shop`
        : canShowAssetBadge
          ? `${totalCount} Total · ${activeCount} Active · ${spareCount} Spare · ${shopCount} Shop`
          : null

    const handleOpenEmbeddedOperators = () =>
        setEmbeddedModal({
            props: {
                initialPositionFilter: config.operatorConfig.positionLabel,
                initialStatusFilter: 'Unassigned Active'
            },
            view: 'operators'
        })

    const showLoadingSkeleton = data.isLoading || data.isRegionLoading

    return (
        <div
            className={`global-dashboard-container dashboard-container global-flush-top flush-top ${config.viewClassName}${selectedId ? ' detail-open' : ''}`}
        >
            {selectedId ? (
                <DetailView
                    {...{ [config.detailIdProp]: selectedIdValue }}
                    onClose={handleDetailClose}
                    onSaved={handleDetailSaved}
                />
            ) : (
                <>
                    <div className="flex w-full max-w-full">
                        <div className="flex-1 min-w-0">
                            <AssetTopSection
                                badge={badge}
                                canShowOperatorBadge={canShowOperatorBadge}
                                config={config}
                                data={data}
                                filters={filters}
                                canExportData={!!exportColumns}
                                isExportDataDisabled={isExportingData || filteredResult.filtered.length === 0}
                                isExportingData={isExportingData}
                                isExportingIssues={isExportingIssues}
                                onAddClick={() => setShowAddSheet(true)}
                                onExportData={handleExportData}
                                onExportIssues={handleExportIssues}
                                onOpenEmbeddedOperators={handleOpenEmbeddedOperators}
                                onOpenRecap={() => modalsRef.current?.openRecap()}
                                onViewModeChange={handleViewModeChange}
                                pageTitle={hideSectionTitle ? null : pageTitle}
                                resetFilters={resetFilters}
                                updateFilter={updateFilter}
                                updateFilterRef={updateFilterRef}
                                userPlantCode={userPlantCode}
                            />
                            {showLoadingSkeleton ? (
                                <AssetListSkeleton
                                    viewMode={filters.viewMode}
                                    columnCount={config.listConfig.headerLabels.length}
                                />
                            ) : isSplitView ? (
                                <AssetSplitView
                                    config={config}
                                    filteredResult={filteredResult}
                                    filters={filters}
                                    leaveRecordRef={leaveRecordRef}
                                    onAdd={() => setShowAddSheet(true)}
                                    onItemChange={handleItemChange}
                                    onOpenRecord={handleSelectItem}
                                    onRecordClosed={refetchAllItems}
                                    onSendMessage={(item, identifier) =>
                                        modalsRef.current?.openSendMessageModal(item, identifier)
                                    }
                                    operators={data.operators}
                                />
                            ) : (
                                <AssetMainContent
                                    config={config}
                                    data={data}
                                    filteredResult={filteredResult}
                                    filters={filters}
                                    handleSelectItem={handleSelectItem}
                                    modalsRef={modalsRef}
                                    onAdd={() => setShowAddSheet(true)}
                                    renderRow={renderRow}
                                    verification={verification}
                                />
                            )}
                        </div>
                        <AssetSidePanel config={config} onClose={() => setSidePanel(null)} sidePanel={sidePanel} />
                    </div>

                    <AssetModals
                        ref={modalsRef}
                        allItems={data.allItems}
                        config={config}
                        filteredOperatorsForRecap={filteredOperatorsForRecap}
                        filteredResult={filteredResult}
                        isLoading={data.isLoading}
                        items={data.items}
                        itemsLoaded={data.itemsLoaded}
                        onSidePanelOpen={sidePanelDelegate}
                        operators={data.operators}
                        plants={data.plants}
                        selectedPlant={filters.selectedPlant}
                        service={config.service}
                        setAllItems={data.setAllItems}
                        setItems={data.setItems}
                        setShowAddSheet={setShowAddSheet}
                        showAddSheet={showAddSheet}
                        verification={verification}
                    />
                    {embeddedModal && (
                        <EmbeddedViewModal
                            embeddedView={embeddedModal.view}
                            embeddedViewProps={embeddedModal.props}
                            onClose={() => setEmbeddedModal(null)}
                        />
                    )}
                </>
            )}
        </div>
    )
}

export default AssetView
