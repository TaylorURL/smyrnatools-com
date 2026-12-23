import React, { useLayoutEffect, useRef, useState } from 'react'

import { useIsMobile } from '../../hooks/devices/useIsMobile'
import { useRevealOnLoad } from '../../hooks/motion/useRevealOnLoad'
import PageHeader from '../layout/PageHeader'
import Switcher from '../layout/Switcher'
import PlantDropdownModal from '../plants/PlantDropdownModal'
import PlantFilterButton from '../plants/PlantFilterButton'
import { FilterSelect } from './top-section/FilterSelect'
import { MobileFilterItem } from './top-section/MobileFilterItem'
import { ResetButton } from './top-section/ResetButton'
import { SearchInput } from './top-section/SearchInput'
import TopSectionBadge from './top-section/TopSectionBadge'
import TopSectionSkeleton from './top-section/TopSectionSkeleton'

const VIEW_OPTIONS = {
    board: { icon: 'fa-table-cells-large', label: 'Board', value: 'board' },
    grid: { icon: 'fa-grip', label: 'Grid', value: 'grid' },
    list: { icon: 'fa-list', label: 'List', value: 'list' }
}
const DEFAULT_VIEW_MODES = ['list', 'grid']

/** The toolbar above every list: counts and actions, then search and filters. It stays at the top
 *  while the list scrolls. With a `title` it draws the page header too, which scrolls away.
 *  `viewModes` names the views the list can switch between, in order. */
function TopSection({
    title,
    badge,
    onPillClick,
    addButtonLabel,
    onAddClick,
    searchInput,
    onSearchInputChange,
    onClearSearch,
    searchPlaceholder,
    viewMode,
    viewModes = DEFAULT_VIEW_MODES,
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
    positionFilter,
    positionOptions,
    onPositionFilterChange,
    showReset,
    onReset,
    hideViewModeToggle = false,
    hidePlantFilter = false,
    customFilters,
    customActions = null,
    isOfficeRegion = false,
    isLoading = false,
    userPlantCode = ''
}) {
    const isMobile = useIsMobile()
    const sectionRef = useRef(null)
    const [isPlantModalOpen, setIsPlantModalOpen] = useState(false)
    const [showMobileFilters, setShowMobileFilters] = useState(false)
    const { revealControls, hideRealContent } = useRevealOnLoad(isLoading)

    // The table headings and the docked panel stick under the toolbar, so the page is told how
    // tall it is each time its controls wrap.
    useLayoutEffect(() => {
        const section = sectionRef.current
        const page = section.closest('.global-dashboard-container') ?? section.parentElement
        const observer = new ResizeObserver(() => {
            const height = Math.floor(section.getBoundingClientRect().height)
            page.style.setProperty('--sticky-cover-height', `${height}px`)
        })
        observer.observe(section)
        return () => observer.disconnect()
    }, [])

    const safePlants = Array.isArray(plants) ? plants : []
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

    const selects = [
        { label: 'Status', onChange: onStatusFilterChange, options: statusOptions, value: statusFilter },
        { label: 'Position', onChange: onPositionFilterChange, options: positionOptions, value: positionFilter },
        { label: 'Freight', onChange: onFreightFilterChange, options: freightOptions, value: freightFilter }
    ].filter(({ options }) => options?.length > 0)

    const filters = [
        !hideViewModeToggle && {
            control: (
                <Switcher
                    options={viewModes.map((mode) => VIEW_OPTIONS[mode])}
                    value={viewMode}
                    onChange={onViewModeChange}
                    ariaLabel="View mode"
                    iconOnly={!isMobile && viewModes === DEFAULT_VIEW_MODES}
                />
            ),
            fullWidth: true,
            label: 'View Mode'
        },
        !hidePlantFilter && {
            control: <PlantFilterButton displayText={plantDisplayText} onClick={() => setIsPlantModalOpen(true)} />,
            label: 'Plant'
        },
        ...selects.map(({ label, onChange, options, value }) => ({
            control: <FilterSelect value={value} options={options} onChange={onChange} ariaLabel={`${label} filter`} />,
            label
        }))
    ].filter(Boolean)

    const actions = (customActions || onAddClick) && (
        <div
            className={`ml-auto flex flex-wrap items-center gap-2 ${revealControls ? 'animate-reveal-right' : ''}`}
            role="group"
            aria-label="Primary actions"
        >
            {customActions}
            {onAddClick && (
                <button type="button" className="btn-primary" onClick={onAddClick}>
                    <i className="fas fa-plus text-[12px]" aria-hidden="true" />
                    <span>{addButtonLabel}</span>
                </button>
            )}
        </div>
    )
    const rowActions = title ? null : actions

    return (
        <>
            {title && <PageHeader title={title} actions={actions} />}
            <div
                ref={sectionRef}
                className={`sticky top-0 z-dropdown bg-bg-secondary px-4 py-4 md:px-6 ${title ? '-mt-4' : ''}`}
                data-section="top"
                aria-label="Page controls"
            >
                {hideRealContent && (
                    <TopSectionSkeleton isMobile={isMobile} hasSummaryRow={Boolean(title || rowActions)} />
                )}
                <div className={hideRealContent ? 'hidden' : 'flex flex-col gap-3'}>
                    {(badge || rowActions) && (
                        <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-2">
                            {badge && (
                                <div className={revealControls ? 'animate-reveal-left' : ''}>
                                    <TopSectionBadge onPillClick={onPillClick}>{badge}</TopSectionBadge>
                                </div>
                            )}
                            {rowActions}
                        </div>
                    )}
                    <div
                        className={`flex items-center gap-2 ${isMobile ? '' : 'flex-wrap'}`}
                        role="region"
                        aria-label="Search and filters"
                    >
                        <SearchInput
                            value={searchInput}
                            onChange={onSearchInputChange}
                            onClear={onClearSearch}
                            placeholder={searchPlaceholder}
                            className={`min-w-0 max-w-xl flex-1 basis-64 ${revealControls ? 'animate-reveal-left' : ''}`}
                        />
                        {isMobile ? (
                            <button
                                type="button"
                                className={`btn-secondary w-9 justify-center px-0 ${showMobileFilters ? 'bg-bg-tertiary' : ''}`}
                                onClick={() => setShowMobileFilters(!showMobileFilters)}
                                aria-label="Toggle Filters"
                                aria-expanded={showMobileFilters}
                            >
                                <i className="fas fa-filter text-[12px]" />
                            </button>
                        ) : (
                            <div
                                className={`ml-auto flex flex-wrap items-center gap-2 ${revealControls ? 'animate-reveal-right' : ''}`}
                                role="group"
                                aria-label="Filters and view options"
                            >
                                {filters.map(({ control, label }) => (
                                    <React.Fragment key={label}>{control}</React.Fragment>
                                ))}
                                {customFilters}
                                {showReset && onReset && <ResetButton onClick={onReset} />}
                            </div>
                        )}
                    </div>
                    {isMobile && showMobileFilters && (
                        <div className="grid grid-cols-2 gap-3 rounded-card border border-border-light bg-bg-primary p-3">
                            {filters.map(({ control, fullWidth, label }) => (
                                <MobileFilterItem key={label} label={label} fullWidth={fullWidth}>
                                    {control}
                                </MobileFilterItem>
                            ))}
                            {customFilters}
                            {showReset && onReset && (
                                <button
                                    type="button"
                                    className="btn-secondary col-span-2 justify-center"
                                    onClick={onReset}
                                >
                                    <i className="fas fa-undo text-[12px]" />
                                    Reset Filters
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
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
