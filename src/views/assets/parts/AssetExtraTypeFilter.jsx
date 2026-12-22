import React from 'react'

import { FilterSelect } from '../../../components/sections/top-section/FilterSelect'

/** An optional third filter after plant and status, such as equipment type. Saved like the others. */
export default function AssetExtraTypeFilter({ config, filters, updateFilterRef }) {
    const { extraTypeFilter } = config
    if (!extraTypeFilter) return null

    const handleChange = (nextValue) => {
        filters.setExtraTypeFilter(nextValue)
        if (extraTypeFilter.persistKey) {
            updateFilterRef.current?.(extraTypeFilter.persistKey, nextValue)
        }
    }

    return (
        <FilterSelect
            ariaLabel={extraTypeFilter.label}
            onChange={handleChange}
            options={[{ label: extraTypeFilter.allLabel, value: '' }, ...extraTypeFilter.options]}
            value={filters.extraTypeFilter}
        />
    )
}
