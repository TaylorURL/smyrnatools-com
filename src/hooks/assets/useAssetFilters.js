import { useEffect, useMemo, useState } from 'react'

const PHONE_MAX_WIDTH = 768

/** True on a phone-width viewport, where the asset views open on the phone's own view
 *  whatever view mode the (desktop-set) preferences hold. */
export const isPhoneViewport = () => typeof window !== 'undefined' && window.innerWidth < PHONE_MAX_WIDTH

/** Creates a debounced wrapper that delays invocation until after `delay` ms of inactivity. */
function debounce(fn, delay) {
    let timer = null
    return (...args) => {
        if (timer) clearTimeout(timer)
        timer = setTimeout(() => fn(...args), delay)
    }
}

/** Filter, sort and search state for AssetView. Filters start from saved preferences, except when
 *  `embedded` in another page, which starts clean. Sort resets each visit. */
export default function useAssetFilters({
    config,
    embedded,
    initialSearch,
    preferences,
    savedFilters,
    updateFilterRef
}) {
    const [extraTypeFilter, setExtraTypeFilter] = useState(() => {
        if (embedded) return ''
        return savedFilters?.equipmentTypeFilter || savedFilters?.typeFilter || ''
    })
    const [freightFilter, setFreightFilter] = useState(() => {
        if (embedded) return ''
        return savedFilters?.freightFilter || ''
    })
    const [searchInput, setSearchInput] = useState(() => {
        if (initialSearch) return initialSearch
        if (embedded) return ''
        return savedFilters?.searchText || ''
    })
    const [searchText, setSearchText] = useState(() => {
        if (initialSearch) return initialSearch
        if (embedded) return ''
        return savedFilters?.searchText || ''
    })
    const [selectedPlant, setSelectedPlant] = useState(() => {
        if (embedded) return ''
        return savedFilters?.selectedPlant || ''
    })
    const [sortDirection, setSortDirection] = useState('asc')
    const [sortKey, setSortKey] = useState('')
    const [statusFilter, setStatusFilter] = useState(() => {
        if (embedded) return ''
        return savedFilters?.statusFilter || ''
    })
    const [viewMode, setViewMode] = useState(() => {
        // Phones start on the list that opens records, or on cards where the only list is a wide table.
        if (isPhoneViewport()) return config.quickFilters ? 'list' : 'grid'
        if (embedded) return config.quickFilters ? 'table' : 'list'
        if (savedFilters?.viewMode != null) return savedFilters.viewMode
        if (preferences.defaultViewMode != null) return preferences.defaultViewMode
        return localStorage.getItem(config.viewModeStorageKey) || 'grid'
    })

    // A search passed in by the parent wins, and may arrive later, so apply it whenever it changes.
    useEffect(() => {
        if (!initialSearch) return
        const timer = setTimeout(() => {
            setSearchText(initialSearch)
            setSearchInput(initialSearch)
        }, 100)
        return () => clearTimeout(timer)
    }, [initialSearch])

    // Keep one debounced setter; a new one would lose the keystroke still waiting to save.
    const debouncedSetSearchText = useMemo(
        () =>
            debounce((value) => {
                setSearchText(value)
                updateFilterRef.current?.('searchText', value)
            }, 300),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        []
    )

    function handleViewModeChange(mode) {
        if (viewMode === mode) return
        setViewMode(mode)
        updateFilterRef.current?.('viewMode', mode)
        localStorage.setItem(config.viewModeStorageKey, mode)
    }

    function handleHeaderClick(label) {
        if (sortKey === label) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        } else {
            setSortKey(label)
            setSortDirection('asc')
        }
    }

    const showReset =
        searchText ||
        selectedPlant ||
        (statusFilter && statusFilter !== 'All Statuses' && statusFilter !== '') ||
        freightFilter ||
        extraTypeFilter

    return {
        debouncedSetSearchText,
        extraTypeFilter,
        freightFilter,
        handleHeaderClick,
        handleViewModeChange,
        searchInput,
        searchText,
        selectedPlant,
        setExtraTypeFilter,
        setFreightFilter,
        setSearchInput,
        setSearchText,
        setSelectedPlant,
        setStatusFilter,
        setViewMode,
        showReset,
        sortDirection,
        sortKey,
        statusFilter,
        viewMode
    }
}
