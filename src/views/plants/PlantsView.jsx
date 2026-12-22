import React, { useEffect, useMemo, useState } from 'react'

import AssetListSkeleton from '../../components/assets/AssetListSkeleton'
import Badge from '../../components/badges/Badge'
import PlantManagersQuickEditModal from '../../components/plants/PlantManagersQuickEditModal'
import PlantsEmptyState from '../../components/plants/PlantsEmptyState'
import ListViewModeSection from '../../components/sections/ListViewModeSection'
import { FilterSelect } from '../../components/sections/top-section/FilterSelect'
import TopSection from '../../components/sections/TopSection'
import { CARD_GRID } from '../../constants/sections/TopSectionConstants'
import { PlantService } from '../../services/plants/PlantService'
import PlantsAddView from './PlantsAddView'
import PlantsDetailView from './PlantsDetailView'

const REGION_TYPE_TO_PLANT_TYPE = {
    Aggregate: 'Aggregate Location',
    Concrete: 'Concrete Plant',
    Office: 'Office Location'
}
const PLANT_TYPE_OPTIONS = ['Concrete Plant', 'Aggregate Location', 'Office Location']
const VIEW_MODE_STORAGE_KEY = 'plants_last_view_mode'

const getPlantCode = (plant) => plant?.plant_code || plant?.plantCode || ''
const getPlantName = (plant) => plant?.plant_name || plant?.plantName || ''
const getPlantManagerIds = (plant) => {
    const raw = plant?.manager_user_ids ?? plant?.managerUserIds
    return Array.isArray(raw) ? raw : []
}
const getPlantType = (region) => REGION_TYPE_TO_PLANT_TYPE[region?.type] || 'N/A'
const getPlantAliasCodes = (plant) => {
    const raw = plant?.colocated_alias_codes ?? plant?.colocatedAliasCodes
    return Array.isArray(raw) ? raw : []
}
const hasColocation = (plant) =>
    Boolean(plant?.location_group_id ?? plant?.locationGroupId) || getPlantAliasCodes(plant).length > 0

/** Tone and icon per plant type, given as Badge tones rather than colours so
 *  the chips follow whichever theme is active. */
const PLANT_TYPE_META = {
    'Aggregate Location': { icon: 'mountain', tone: 'warning' },
    'Concrete Plant': { icon: 'industry', tone: 'accent' },
    'Office Location': { icon: 'building', tone: 'success' }
}
const DEFAULT_TYPE_META = { icon: 'map-marker-alt', tone: 'neutral' }

const LIST_COLUMN_LABELS = ['Plant Code', 'Name', 'Region', 'Type', 'Managers']
const LIST_COLUMN_WIDTHS = ['16%', '26%', '20%', '20%', '18%']

const formatManagerCount = (count) => (count === 0 ? 'No managers' : `${count} manager${count === 1 ? '' : 's'}`)

/** The link icon beside the code of a plant that shares its site with others. */
function ColocationMark({ plant }) {
    if (!hasColocation(plant)) return null
    const aliasCodes = getPlantAliasCodes(plant)
    return (
        <i
            className="fas fa-link text-[10px] text-accent"
            title={aliasCodes.length ? `Co-located with ${aliasCodes.join(', ')}` : 'Co-located with other plants'}
            aria-hidden="true"
        />
    )
}

function PlantGridCard({ plant, region, plantType, managerCount, onSelect, onManageManagers }) {
    const meta = PLANT_TYPE_META[plantType] || DEFAULT_TYPE_META
    const code = getPlantCode(plant)
    const name = getPlantName(plant)
    const aliasCodes = getPlantAliasCodes(plant)
    return (
        <button
            type="button"
            className="flex flex-col overflow-hidden rounded-card border border-border-light bg-bg-primary p-0 text-left transition-colors duration-150 hover:border-border-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary"
            onClick={() => onSelect(code)}
            aria-label={`Open plant ${code}${name ? ` — ${name}` : ''}`}
        >
            <div className="flex w-full items-start gap-3 p-4">
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <span className="truncate font-heading text-[15px] font-semibold text-text-primary">
                            #{code}
                        </span>
                        <ColocationMark plant={plant} />
                    </div>
                    <div className="truncate text-[13px] text-text-secondary">{name || '—'}</div>
                </div>
                <Badge tone={meta.tone} icon={meta.icon}>
                    {plantType}
                </Badge>
            </div>

            <div className="grid w-full grid-cols-2 gap-4 border-t border-border-light px-4 py-3">
                <div className="flex min-w-0 flex-col">
                    <span className="text-[12px] font-medium text-text-secondary">Region</span>
                    <span className="truncate text-[13px] text-text-primary">{region?.regionName || 'N/A'}</span>
                </div>
                <div className="flex min-w-0 flex-col">
                    <span className="text-[12px] font-medium text-text-secondary">Region Code</span>
                    <span className="truncate text-[13px] text-text-primary">{region?.regionCode || '—'}</span>
                </div>
            </div>

            {aliasCodes.length > 0 && (
                <div className="flex w-full flex-wrap items-center gap-1 border-t border-border-light px-4 py-2">
                    <span className="text-[12px] font-medium text-text-secondary">Shares site with</span>
                    {aliasCodes.map((alias) => (
                        <Badge key={alias} tone="accent">
                            {alias}
                        </Badge>
                    ))}
                </div>
            )}

            <div
                className="mt-auto flex w-full border-t border-border-light"
                onClick={(event) => event.stopPropagation()}
                role="presentation"
            >
                <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                        event.stopPropagation()
                        onManageManagers(plant)
                    }}
                    onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            event.stopPropagation()
                            onManageManagers(plant)
                        }
                    }}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-2 py-2 text-[12px] font-medium text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                    title="Attach or remove managers for this plant"
                    aria-label="Manage plant managers"
                >
                    <i className="fas fa-user-tie" aria-hidden="true" />
                    {formatManagerCount(managerCount)}
                    <i className="fas fa-pen text-[10px] text-text-tertiary" aria-hidden="true" />
                </span>
            </div>
        </button>
    )
}

/** All plants as a list or grid, with search, region and type filters. Each plant's type comes
 *  from its region. */
function PlantsView({ title = 'Plants' }) {
    const [plants, setPlants] = useState([])
    const [regions, setRegions] = useState([])
    const [plantRegionMap, setPlantRegionMap] = useState({})
    const [isLoading, setIsLoading] = useState(true)
    const [searchText, setSearchText] = useState('')
    const [showAddSheet, setShowAddSheet] = useState(false)
    const [selectedPlant, setSelectedPlant] = useState(null)
    const [managersEditPlant, setManagersEditPlant] = useState(null)
    const [selectedRegion, setSelectedRegion] = useState('')
    const [selectedPlantType, setSelectedPlantType] = useState('')
    const [viewMode, setViewMode] = useState(() => localStorage.getItem(VIEW_MODE_STORAGE_KEY) || 'grid')
    const handleViewModeChange = (next) => {
        setViewMode(next)
        localStorage.setItem(VIEW_MODE_STORAGE_KEY, next)
    }
    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true)
            try {
                const [plantsData, regionsData] = await Promise.all([
                    PlantService.fetchPlants(),
                    PlantService.fetchRegions()
                ])
                setPlants(plantsData)
                setRegions(regionsData)
                const regionPlantsResults = await Promise.all(
                    regionsData.map((r) => PlantService.fetchRegionPlants(r.regionCode).catch(() => []))
                )
                const map = {}
                regionsData.forEach((region, index) => {
                    const plantsForRegion = regionPlantsResults[index] || []
                    plantsForRegion.forEach((p) => {
                        map[p.plantCode] = region
                    })
                })
                setPlantRegionMap(map)
            } finally {
                setIsLoading(false)
            }
        }
        fetchData()
    }, [])
    const handleSelectPlant = (plantCode) => setSelectedPlant(plants.find((p) => getPlantCode(p) === plantCode))
    const handlePlantAdded = (newPlant) => setPlants((prev) => [...prev, newPlant])
    const handlePlantDeleted = (plantCode) => {
        setPlants((prev) => prev.filter((p) => getPlantCode(p) !== plantCode))
        setSelectedPlant(null)
    }
    const handlePlantUpdated = async (plantCode) => {
        const updatedPlants = await PlantService.fetchPlants()
        setPlants(updatedPlants)
        setSelectedPlant(updatedPlants.find((p) => getPlantCode(p) === plantCode) || null)
    }
    /** Patches the local plants array with a new manager list for one plant
     *  so the row's count badge flips immediately when the modal saves. */
    const handleManagersSaved = (plantCode, managerIds) => {
        setPlants((prev) =>
            prev.map((p) => {
                if (getPlantCode(p) !== plantCode) return p
                return { ...p, managerUserIds: managerIds, manager_user_ids: managerIds }
            })
        )
    }
    const filteredPlants = useMemo(
        () =>
            plants.filter((plant) => {
                const normalizedSearch = searchText.trim().toLowerCase()
                const code = getPlantCode(plant)
                const name = getPlantName(plant)
                const searchMatch =
                    !normalizedSearch ||
                    name.toLowerCase().includes(normalizedSearch) ||
                    code.toLowerCase().includes(normalizedSearch)
                const region = plantRegionMap[code]
                const regionMatch =
                    !selectedRegion || selectedRegion === 'All Regions' || region?.regionCode === selectedRegion
                const plantType = getPlantType(region)
                const plantTypeMatch =
                    !selectedPlantType || selectedPlantType === 'All Types' || plantType === selectedPlantType
                return searchMatch && regionMatch && plantTypeMatch
            }),
        [plants, plantRegionMap, searchText, selectedRegion, selectedPlantType]
    )

    /** Total plus a per-type breakdown. A plant whose region has no recognised
     *  type counts toward the total and toward none of the three. */
    const badge = useMemo(() => {
        const counts = { Aggregate: 0, Concrete: 0, Office: 0 }
        plants.forEach((plant) => {
            const region = plantRegionMap[getPlantCode(plant)]
            const type = region?.type
            if (type && counts[type] !== undefined) counts[type] += 1
        })
        return `${plants.length} Total · ${counts.Concrete} Concrete · ${counts.Aggregate} Aggregate · ${counts.Office} Office`
    }, [plants, plantRegionMap])

    const resetFilters = () => {
        setSearchText('')
        setSelectedRegion('')
        setSelectedPlantType('')
    }
    const customFilters = (
        <>
            <FilterSelect
                value={selectedRegion}
                options={[
                    { label: 'All Regions', value: '' },
                    ...regions.map((r) => ({ label: r.regionName, value: r.regionCode }))
                ]}
                onChange={setSelectedRegion}
                ariaLabel="Region filter"
            />
            <FilterSelect
                value={selectedPlantType}
                options={[{ label: 'All Location Types', value: '' }, ...PLANT_TYPE_OPTIONS]}
                onChange={setSelectedPlantType}
                ariaLabel="Location type filter"
            />
        </>
    )
    const renderRow = (plant) => {
        const code = getPlantCode(plant)
        const region = plantRegionMap[code]
        const plantType = getPlantType(region)
        const meta = PLANT_TYPE_META[plantType] || DEFAULT_TYPE_META
        return (
            <tr
                key={code}
                onClick={() => handleSelectPlant(code)}
                tabIndex={0}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleSelectPlant(code)
                    }
                }}
            >
                <td className="font-mono font-semibold">
                    <span className="inline-flex items-center gap-2">
                        {code}
                        <ColocationMark plant={plant} />
                    </span>
                </td>
                <td className="font-medium">{getPlantName(plant)}</td>
                <td className="text-text-secondary">{region?.regionName || 'N/A'}</td>
                <td>
                    <Badge tone={meta.tone} icon={meta.icon}>
                        {plantType}
                    </Badge>
                </td>
                <td>
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation()
                            setManagersEditPlant(plant)
                        }}
                        className="btn-secondary"
                        title="Attach or remove managers for this plant"
                        aria-label="Manage plant managers"
                    >
                        <i className="fas fa-user-tie text-[12px] text-text-tertiary" aria-hidden="true" />
                        <span>{formatManagerCount(getPlantManagerIds(plant).length)}</span>
                        <i className="fas fa-pen text-[10px] text-text-tertiary" aria-hidden="true" />
                    </button>
                </td>
            </tr>
        )
    }
    if (selectedPlant) {
        return (
            <div className="min-h-screen supports-[height:1dvh]:min-h-[100dvh] bg-bg-secondary">
                <PlantsDetailView
                    plant={selectedPlant}
                    onClose={() => setSelectedPlant(null)}
                    onDelete={handlePlantDeleted}
                    onUpdate={handlePlantUpdated}
                />
            </div>
        )
    }
    return (
        <div className="min-h-screen supports-[height:1dvh]:min-h-[100dvh] bg-bg-secondary">
            <TopSection
                title={title}
                badge={badge}
                addButtonLabel="Add Plant"
                onAddClick={() => setShowAddSheet(true)}
                searchInput={searchText}
                onSearchInputChange={setSearchText}
                onClearSearch={() => setSearchText('')}
                searchPlaceholder="Search by plant name or code..."
                viewMode={viewMode}
                onViewModeChange={handleViewModeChange}
                customFilters={customFilters}
                showReset={!!(searchText || selectedRegion || selectedPlantType)}
                onReset={resetFilters}
                hidePlantFilter={true}
            />
            {isLoading ? (
                <AssetListSkeleton viewMode={viewMode} columnCount={LIST_COLUMN_LABELS.length} />
            ) : !filteredPlants.length ? (
                <div className="px-4 pb-6 md:px-6">
                    <PlantsEmptyState hasSearch={!!searchText} onAddClick={() => setShowAddSheet(true)} />
                </div>
            ) : viewMode === 'grid' ? (
                <div className={CARD_GRID}>
                    {filteredPlants.map((plant) => {
                        const code = getPlantCode(plant)
                        const region = plantRegionMap[code]
                        return (
                            <PlantGridCard
                                key={code}
                                plant={plant}
                                region={region}
                                plantType={getPlantType(region)}
                                managerCount={getPlantManagerIds(plant).length}
                                onSelect={handleSelectPlant}
                                onManageManagers={setManagersEditPlant}
                            />
                        )
                    })}
                </div>
            ) : (
                <ListViewModeSection
                    colWidths={LIST_COLUMN_WIDTHS}
                    items={filteredPlants}
                    labels={LIST_COLUMN_LABELS}
                    renderRow={renderRow}
                />
            )}
            {showAddSheet && <PlantsAddView onClose={() => setShowAddSheet(false)} onPlantAdded={handlePlantAdded} />}
            {managersEditPlant && (
                <PlantManagersQuickEditModal
                    plant={managersEditPlant}
                    onClose={() => setManagersEditPlant(null)}
                    onSaved={(persistedIds) => handleManagersSaved(getPlantCode(managersEditPlant), persistedIds)}
                />
            )}
        </div>
    )
}

export default PlantsView
