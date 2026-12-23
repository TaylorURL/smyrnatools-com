import React from 'react'

import TopSection from '../../../components/sections/TopSection'
import AssetExtraTypeFilter from './AssetExtraTypeFilter'
import AssetSortMenu from './AssetSortMenu'
import AssetTopActions from './AssetTopActions'

const STATUS_PILLS = ['Active', 'In Shop', 'Spare']

/** `TopSection` for assets: badge, recap and export buttons, the extra filter, and saved filters. */
export default function AssetTopSection({
    badge,
    canExportData,
    canShowOperatorBadge,
    config,
    data,
    filters,
    isExportDataDisabled,
    isExportingData,
    isExportingIssues,
    onAddClick,
    onExportData,
    onExportIssues,
    onOpenEmbeddedOperators,
    onOpenRecap,
    pageTitle,
    resetFilters,
    updateFilter,
    updateFilterRef,
    userPlantCode
}) {
    const customActions = (
        <AssetTopActions
            canExportData={canExportData}
            config={config}
            isExportDataDisabled={isExportDataDisabled}
            isExportDisabled={isExportingIssues || data.items.length === 0}
            isExportingData={isExportingData}
            isExportingIssues={isExportingIssues}
            onExportData={onExportData}
            onExportIssues={onExportIssues}
            onOpenRecap={onOpenRecap}
        />
    )

    const customFilters = config.extraTypeFilter ? (
        <AssetExtraTypeFilter config={config} filters={filters} updateFilterRef={updateFilterRef} />
    ) : config.sortMenu ? (
        <AssetSortMenu filters={filters} options={config.sortMenu} />
    ) : undefined

    const handlePillClick = (label) => {
        if (label === 'Unassigned Operators' && canShowOperatorBadge) {
            onOpenEmbeddedOperators()
        } else if (label === 'Total') {
            filters.setStatusFilter('')
            updateFilter?.('statusFilter', '')
        } else if (STATUS_PILLS.includes(label)) {
            filters.setStatusFilter(label)
            updateFilter?.('statusFilter', label)
        }
    }

    const handleReset = () => {
        filters.setSearchText('')
        filters.setSearchInput('')
        filters.setSelectedPlant('')
        filters.setStatusFilter('')
        filters.setFreightFilter('')
        filters.setExtraTypeFilter('')
        if (resetFilters) resetFilters({ currentViewMode: filters.viewMode, keepViewMode: true })
    }

    return (
        <TopSection
            addButtonLabel={config.addButtonLabel}
            badge={badge}
            customActions={customActions}
            customFilters={customFilters}
            freightFilter={config.freightOptions ? filters.freightFilter : undefined}
            freightOptions={config.freightOptions}
            isLoading={data.isLoading || data.isRegionLoading}
            onAddClick={onAddClick}
            onClearSearch={() => {
                filters.setSearchInput('')
                filters.debouncedSetSearchText('')
            }}
            onFreightFilterChange={
                config.freightOptions
                    ? (v) => {
                          filters.setFreightFilter(v)
                          updateFilter?.('freightFilter', v)
                      }
                    : undefined
            }
            onPillClick={handlePillClick}
            onReset={handleReset}
            onSearchInputChange={(v) => {
                filters.setSearchInput(v)
                filters.debouncedSetSearchText(v)
            }}
            onSelectedPlantChange={(v) => {
                filters.setSelectedPlant(v)
                updateFilter?.('selectedPlant', v)
            }}
            onStatusFilterChange={(v) => {
                filters.setStatusFilter(v)
                updateFilter?.('statusFilter', v)
            }}
            onViewModeChange={filters.handleViewModeChange}
            plants={data.plants}
            regionPlantCodes={data.regionPlantCodes}
            searchInput={filters.searchInput}
            searchPlaceholder={config.searchPlaceholder}
            selectedPlant={filters.selectedPlant}
            showReset={filters.showReset}
            statusFilter={filters.statusFilter}
            statusOptions={config.statusOptions}
            title={pageTitle}
            userPlantCode={userPlantCode}
            viewMode={filters.viewMode}
        />
    )
}
