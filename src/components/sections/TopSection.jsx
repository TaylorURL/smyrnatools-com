import React, { useState } from 'react'

import TopSectionDesktop from '../../app/components/sections/top-section/TopSectionDesktop'
import TopSectionMobile from '../../app/components/sections/top-section/TopSectionMobile'
import TopSectionSkeleton from '../../app/components/sections/top-section/TopSectionSkeleton'
import { DEFAULT_ACCENT_COLOR } from '../../app/constants/themeConstants'
import { DEFAULT_COL_WIDTHS, DEFAULT_LIST_LABELS } from '../../app/constants/topSectionConstants'
import { usePreferences } from '../../app/context/PreferencesContext'
import { useIsMobile } from '../../app/hooks/useIsMobile'
import { useRevealOnLoad } from '../../app/hooks/useRevealOnLoad'
import { useTopSectionHeight } from '../../app/hooks/useTopSectionHeight'
import PlantDropdownModal from '../plants/PlantDropdownModal'

function TopSection({
    title,
    badge,
    onBadgeClick,
    onPillClick,
    onToggleSidebar,
    addButtonLabel,
    onAddClick,
    searchInput,
    onSearchInputChange,
    onClearSearch,
    searchPlaceholder,
    viewMode,
    onViewModeChange,
    plants,
    regionPlantCodes,
    selectedPlant,
    onSelectedPlantChange,
    statusFilter,
    statusOptions,
    onStatusFilterChange,
    freightFilter,
    freightOptions,
    onFreightFilterChange,
    showReset,
    onReset,
    forwardedRef,
    sticky = true,
    tightTop = false,
    positionFilter,
    positionOptions,
    onPositionFilterChange,
    hideViewModeToggle = false,
    listLabels,
    colWidths,
    customFilters,
    hidePlantFilter = false,
    hideSearchBar = false,
    onHeaderClick,
    sortKey,
    sortDirection,
    isOfficeRegion = false,
    customActions = null,
    customBottomContent = null,
    customBottomSkeleton = null,
    isLoading = false,
    userPlantCode = ''
}) {
    const { preferences } = usePreferences()
    const accentColor = preferences.accentColor || DEFAULT_ACCENT_COLOR
    const isMobile = useIsMobile()
    const [isPlantModalOpen, setIsPlantModalOpen] = useState(false)
    const [showMobileFilters, setShowMobileFilters] = useState(false)
    const safePlants = Array.isArray(plants) ? plants : []
    const safeStatusOptions = Array.isArray(statusOptions) ? statusOptions : []
    const safePositionOptions = Array.isArray(positionOptions) ? positionOptions : []
    const safeFreightOptions = Array.isArray(freightOptions) ? freightOptions : []
    const safeListLabels = Array.isArray(listLabels) && listLabels.length > 0 ? listLabels : DEFAULT_LIST_LABELS
    const safeColWidths = Array.isArray(colWidths) && colWidths.length > 0 ? colWidths : DEFAULT_COL_WIDTHS
    const filteredPlants =
        isOfficeRegion || !regionPlantCodes || regionPlantCodes.size === 0
            ? safePlants
            : safePlants.filter((p) =>
                  regionPlantCodes.has(
                      String(p.plantCode || p.plant_code || '')
                          .trim()
                          .toUpperCase()
                  )
              )
    const selectedPlantObj = safePlants.find((p) => (p.plantCode || p.plant_code) === selectedPlant)
    const plantDisplayText = selectedPlant?.startsWith('DISTRICT:')
        ? selectedPlant.slice(9)
        : selectedPlant && selectedPlantObj
          ? `(${selectedPlantObj.plantCode || selectedPlantObj.plant_code}) ${selectedPlantObj.plantName || selectedPlantObj.plant_name}`
          : 'All Plants'

    useTopSectionHeight(forwardedRef)

    // In list view the column headings close the section and the table picks
    // up straight under them, so the section drops its bottom padding there.
    const endsWithListHeader = !isMobile && viewMode === 'list'
    const sectionClasses = `${tightTop ? 'px-4' : 'px-4 sm:px-6 lg:px-8'} pt-4 ${endsWithListHeader ? 'pb-0' : 'pb-4'} ${sticky ? 'sticky top-0 z-dropdown' : ''}`
    const sectionStyle = { background: 'var(--bg-secondary)' }
    const { revealControls, hideRealContent } = useRevealOnLoad(isLoading)

    const skeletonContent = <TopSectionSkeleton isMobile={isMobile} customBottomSkeleton={customBottomSkeleton} />

    const sharedLayoutProps = {
        accentColor,
        addButtonLabel,
        badge,
        customActions,
        customBottomContent,
        customFilters,
        forwardedRef,
        freightFilter,
        hidePlantFilter,
        hideRealContent,
        hideSearchBar,
        hideViewModeToggle,
        onAddClick,
        onBadgeClick,
        onClearSearch,
        onFreightFilterChange,
        onPillClick,
        onPositionFilterChange,
        onReset,
        onSearchInputChange,
        onStatusFilterChange,
        onToggleSidebar,
        onViewModeChange,
        plantDisplayText,
        positionFilter,
        revealControls,
        safeFreightOptions,
        safePositionOptions,
        safeStatusOptions,
        searchInput,
        searchPlaceholder,
        sectionClasses,
        sectionStyle,
        setIsPlantModalOpen,
        showReset,
        skeletonContent,
        statusFilter,
        title,
        viewMode
    }

    if (isMobile) {
        return (
            <>
                <TopSectionMobile
                    {...sharedLayoutProps}
                    showMobileFilters={showMobileFilters}
                    setShowMobileFilters={setShowMobileFilters}
                />
                {isPlantModalOpen && (
                    <PlantDropdownModal
                        isOpen={isPlantModalOpen}
                        onClose={() => setIsPlantModalOpen(false)}
                        plants={filteredPlants}
                        onSelect={onSelectedPlantChange}
                        showAllPlants={true}
                        selectedPlantCode={selectedPlant || ''}
                        userPlantCode={userPlantCode}
                    />
                )}
            </>
        )
    }

    return (
        <>
            <TopSectionDesktop
                {...sharedLayoutProps}
                safeListLabels={safeListLabels}
                safeColWidths={safeColWidths}
                sortKey={sortKey}
                sortDirection={sortDirection}
                onHeaderClick={onHeaderClick}
            />
            {isPlantModalOpen && (
                <PlantDropdownModal
                    isOpen={isPlantModalOpen}
                    onClose={() => setIsPlantModalOpen(false)}
                    plants={filteredPlants}
                    onSelect={onSelectedPlantChange}
                    showAllPlants={true}
                    selectedPlantCode={selectedPlant || ''}
                    userPlantCode={userPlantCode}
                />
            )}
        </>
    )
}

export default TopSection
