import React from 'react'

import TopSection from '../../../components/sections/TopSection'
import AssetExtraTypeFilter from './AssetExtraTypeFilter'
import AssetTopActions from './AssetTopActions'

const STATUS_PILL_MAP = { Active: 'Active', Shop: 'In Shop', Spare: 'Spare' }

/** The views of a type with quick filters: its list opens records beside it, so the full table is a
 *  view of its own. */
const SPLIT_VIEW_OPTIONS = [
    { icon: 'fa-table-columns', label: 'List', value: 'list' },
    { icon: 'fa-table', label: 'Table', value: 'table' },
    { icon: 'fa-grip', label: 'Grid', value: 'grid' }
]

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
    onViewModeChange,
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
    ) : undefined

    const handlePillClick = (label) => {
        if (label === 'Drivers Without a Truck' && canShowOperatorBadge) {
            onOpenEmbeddedOperators()
        } else if (label === 'Total') {
            filters.setStatusFilter('')
            updateFilter?.('statusFilter', '')
        } else if (STATUS_PILL_MAP[label]) {
            filters.setStatusFilter(STATUS_PILL_MAP[label])
            updateFilter?.('statusFilter', STATUS_PILL_MAP[label])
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
            onViewModeChange={onViewModeChange}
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
            viewOptions={config.quickFilters ? SPLIT_VIEW_OPTIONS : undefined}
        />
    )
}
