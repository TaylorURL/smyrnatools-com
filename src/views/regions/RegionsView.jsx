import React, { useEffect, useMemo, useState } from 'react'

import AssetListSkeleton from '../../components/assets/AssetListSkeleton'
import Badge from '../../components/badges/Badge'
import ListViewModeSection from '../../components/sections/ListViewModeSection'
import { FilterSelect } from '../../components/sections/top-section/FilterSelect'
import TopSection from '../../components/sections/TopSection'
import { CARD_GRID } from '../../constants/sections/TopSectionConstants'
import { PlantService } from '../../services/plants/PlantService'
import RegionsAddView from './RegionsAddView'
import RegionsDetailView from './RegionsDetailView'

const VIEW_MODE_STORAGE_KEY = 'regions_last_view_mode'

const getRegionCode = (region) => region?.region_code || region?.regionCode || ''
const getRegionName = (region) => region?.region_name || region?.regionName || ''
const getRegionType = (region) => region?.type || region?.region_type || ''

/** Tone and icon per region type, given as Badge tones rather than colours so
 *  the chips follow whichever theme is active. */
const REGION_TYPE_META = {
    Aggregate: { icon: 'mountain', tone: 'warning' },
    Concrete: { icon: 'industry', tone: 'accent' },
    Office: { icon: 'building', tone: 'success' }
}
const DEFAULT_TYPE_META = { icon: 'map-marker-alt', tone: 'neutral' }

const LIST_COLUMN_LABELS = ['Region Code', 'Name', 'Type']
const LIST_COLUMN_WIDTHS = ['25%', '50%', '25%']

function RegionGridCard({ region, onSelect }) {
    const type = getRegionType(region)
    const meta = REGION_TYPE_META[type] || DEFAULT_TYPE_META
    const code = getRegionCode(region)
    const name = getRegionName(region)
    return (
        <button
            type="button"
            className="flex flex-col rounded-card border border-border-light bg-bg-primary p-0 text-left transition-colors duration-150 hover:border-border-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
            onClick={() => onSelect(code)}
            aria-label={`Open region ${code}${name ? ` — ${name}` : ''}`}
        >
            <div className="flex w-full items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                    <div className="truncate font-heading text-[15px] font-semibold text-text-primary">#{code}</div>
                    <div className="truncate text-[12px] font-medium text-text-secondary">Region</div>
                </div>
                <Badge tone={meta.tone} icon={meta.icon}>
                    {type || 'N/A'}
                </Badge>
            </div>

            <div className="w-full border-t border-border-light px-4 py-3">
                <span className="block text-[12px] font-medium text-text-secondary">Name</span>
                <span className="block truncate text-[13px] text-text-primary">{name || '—'}</span>
            </div>
        </button>
    )
}

/** All regions as a list or grid, with search and a type filter. Opens RegionsDetailView to edit. */
function RegionsView({ title = 'Regions' }) {
    const [regions, setRegions] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [searchText, setSearchText] = useState('')
    const [showAddSheet, setShowAddSheet] = useState(false)
    const [selectedRegion, setSelectedRegion] = useState(null)
    const [selectedType, setSelectedType] = useState('')
    const [viewMode, setViewMode] = useState(() => localStorage.getItem(VIEW_MODE_STORAGE_KEY) || 'grid')
    const handleViewModeChange = (next) => {
        setViewMode(next)
        localStorage.setItem(VIEW_MODE_STORAGE_KEY, next)
    }
    useEffect(() => {
        async function fetchRegions() {
            setIsLoading(true)
            try {
                const data = await PlantService.fetchRegions()
                setRegions(data)
            } finally {
                setIsLoading(false)
            }
        }
        fetchRegions()
    }, [])
    function handleSelectRegion(regionCode) {
        const region = regions.find((r) => getRegionCode(r) === regionCode)
        setSelectedRegion(region)
    }
    function handleRegionAdded(newRegion) {
        setRegions((prev) => [...prev, newRegion])
    }
    async function handleRegionDeleted(regionCode) {
        setRegions((prev) => prev.filter((r) => getRegionCode(r) !== regionCode))
        setSelectedRegion(null)
    }
    async function handleRegionUpdated(regionCode) {
        const updatedRegions = await PlantService.fetchRegions()
        setRegions(updatedRegions)
        setSelectedRegion(updatedRegions.find((r) => getRegionCode(r) === regionCode) || null)
    }
    const filteredRegions = useMemo(
        () =>
            regions.filter((region) => {
                const normalizedSearch = searchText.trim().toLowerCase()
                const name = getRegionName(region).toLowerCase()
                const code = getRegionCode(region).toLowerCase()
                const type = getRegionType(region).toLowerCase()
                const searchMatch =
                    !normalizedSearch ||
                    name.includes(normalizedSearch) ||
                    code.includes(normalizedSearch) ||
                    type.includes(normalizedSearch)
                const typeMatch =
                    !selectedType || selectedType === 'All Types' || getRegionType(region) === selectedType
                return searchMatch && typeMatch
            }),
        [regions, searchText, selectedType]
    )

    /** Total plus a per-type breakdown. A region with an unrecognised type
     *  counts toward the total and toward none of the three. */
    const badge = useMemo(() => {
        const counts = { Aggregate: 0, Concrete: 0, Office: 0 }
        regions.forEach((region) => {
            const type = getRegionType(region)
            if (counts[type] !== undefined) counts[type] += 1
        })
        return `${regions.length} Total · ${counts.Concrete} Concrete · ${counts.Aggregate} Aggregate · ${counts.Office} Office`
    }, [regions])

    const customFilters = (
        <FilterSelect
            value={selectedType}
            options={[{ label: 'All Types', value: '' }, 'Concrete', 'Aggregate', 'Office']}
            onChange={setSelectedType}
            ariaLabel="Region type filter"
        />
    )
    const showReset = !!(searchText || selectedType)
    const onReset = () => {
        setSearchText('')
        setSelectedType('')
    }
    const renderRow = (region) => {
        const type = getRegionType(region)
        const meta = REGION_TYPE_META[type] || DEFAULT_TYPE_META
        const code = getRegionCode(region)
        return (
            <tr
                key={code}
                onClick={() => handleSelectRegion(code)}
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleSelectRegion(code)
                    }
                }}
            >
                <td className="font-mono font-semibold">{code}</td>
                <td className="font-medium">{getRegionName(region)}</td>
                <td>
                    <Badge tone={meta.tone} icon={meta.icon}>
                        {type || 'N/A'}
                    </Badge>
                </td>
            </tr>
        )
    }
    if (selectedRegion) {
        return (
            <div className="min-h-screen supports-[height:1dvh]:min-h-[100dvh] bg-bg-secondary">
                <RegionsDetailView
                    region={selectedRegion}
                    onClose={() => setSelectedRegion(null)}
                    onDelete={handleRegionDeleted}
                    onUpdate={handleRegionUpdated}
                />
            </div>
        )
    }
    return (
        <div className="min-h-screen supports-[height:1dvh]:min-h-[100dvh] bg-bg-secondary">
            <TopSection
                title={title}
                badge={badge}
                addButtonLabel="Add Region"
                onAddClick={() => setShowAddSheet(true)}
                searchInput={searchText}
                onSearchInputChange={setSearchText}
                onClearSearch={() => setSearchText('')}
                searchPlaceholder="Search by region name, code, or type..."
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                customFilters={customFilters}
                showReset={showReset}
                onReset={onReset}
                hidePlantFilter={true}
            />
            {isLoading ? (
                <AssetListSkeleton viewMode={viewMode} columnCount={LIST_COLUMN_LABELS.length} />
            ) : filteredRegions.length === 0 ? (
                <div className="px-4 pb-6 md:px-6">
                    <RegionsEmptyState hasSearch={!!searchText} onAddClick={() => setShowAddSheet(true)} />
                </div>
            ) : viewMode === 'grid' ? (
                <div className={CARD_GRID}>
                    {filteredRegions.map((region) => (
                        <RegionGridCard key={getRegionCode(region)} region={region} onSelect={handleSelectRegion} />
                    ))}
                </div>
            ) : (
                <ListViewModeSection
                    colWidths={LIST_COLUMN_WIDTHS}
                    items={filteredRegions}
                    labels={LIST_COLUMN_LABELS}
                    renderRow={renderRow}
                />
            )}
            {showAddSheet && (
                <RegionsAddView onClose={() => setShowAddSheet(false)} onRegionAdded={handleRegionAdded} />
            )}
        </div>
    )
}

function RegionsEmptyState({ hasSearch, onAddClick }) {
    return (
        <div className="flex flex-col items-center justify-center rounded-card border border-border-light bg-bg-primary px-6 py-16 text-center animate-fade-in motion-reduce:animate-none">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-accent/10 text-accent">
                <i className="fas fa-map-marker-alt text-3xl" aria-hidden="true" />
            </div>
            <h3 className="mb-2 font-heading text-xl font-semibold text-text-primary">No Regions Found</h3>
            <p className="mb-6 max-w-md text-sm text-text-secondary">
                {hasSearch ? 'No regions match your search criteria.' : 'There are no regions in the system yet.'}
            </p>
            <button
                type="button"
                className="rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white transition duration-150 hover:bg-accent-hover hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none motion-reduce:transform-none"
                onClick={onAddClick}
            >
                Add Region
            </button>
        </div>
    )
}

export default RegionsView
