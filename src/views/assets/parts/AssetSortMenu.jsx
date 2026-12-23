import React from 'react'

import { FilterSelect } from '../../../components/sections/top-section/FilterSelect'
import { MobileFilterItem } from '../../../components/sections/top-section/MobileFilterItem'
import { useIsMobile } from '../../../hooks/devices/useIsMobile'

/** Sorts a list by something it may have no column for, in list and card view. */
export default function AssetSortMenu({ filters, options }) {
    const isMobile = useIsMobile()
    const isAscending = filters.sortDirection === 'asc'
    const direction = isAscending ? 'Ascending' : 'Descending'
    const menu = (
        <div className="flex items-center gap-2">
            <FilterSelect
                ariaLabel="Sort"
                onChange={filters.handleSortChange}
                options={[
                    { label: 'Default Order', value: '' },
                    ...options.map((label) => ({ label: isMobile ? label : `Sort by ${label}`, value: label }))
                ]}
                value={filters.sortKey}
            />
            {filters.sortKey && (
                <button
                    type="button"
                    onClick={() => filters.handleHeaderClick(filters.sortKey)}
                    aria-label={`${direction}, Reverse Order`}
                    title={direction}
                    className="btn-secondary w-9 shrink-0 justify-center px-0"
                >
                    <i
                        className={`fas ${isAscending ? 'fa-arrow-up-short-wide' : 'fa-arrow-down-wide-short'} text-[12px]`}
                        aria-hidden="true"
                    />
                </button>
            )}
        </div>
    )
    return isMobile ? (
        <MobileFilterItem label="Sort" fullWidth>
            {menu}
        </MobileFilterItem>
    ) : (
        menu
    )
}
