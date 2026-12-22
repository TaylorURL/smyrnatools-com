import React, { useEffect, useMemo, useState } from 'react'

import AssetListSkeleton from '../../components/assets/AssetListSkeleton'
import Badge from '../../components/badges/Badge'
import EmptyState from '../../components/layout/EmptyState'
import PlaceCard, { PlaceCardField } from '../../components/plants/PlaceCard'
import PlantManagersQuickEditModal from '../../components/plants/PlantManagersQuickEditModal'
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

/** Opens the managers dialog from a card or a table row, without opening the plant behind it. */
function ManagersButton({ className = '', onManage, plant }) {
    const countLabel = formatManagerCount(getPlantManagerIds(plant).length)
    return (
        <button
            type="button"
            onClick={(event) => {
                event.stopPropagation()
                onManage(plant)
            }}
            className={`btn-secondary ${className}`}
            title="Attach or remove managers for this plant"
            aria-label={`${countLabel}, manage plant managers`}
        >
            <i className="fas fa-user-tie text-[12px] text-text-tertiary" aria-hidden="true" />
            <span>{countLabel}</span>
            <i className="fas fa-pen text-[10px] text-text-tertiary" aria-hidden="true" />
        </button>
    )
}

function PlantGridCard({ plant, region, plantType, onSelect, onManageManagers }) {
    const meta = PLANT_TYPE_META[plantType] || DEFAULT_TYPE_META
    const code = getPlantCode(plant)
    const name = getPlantName(plant)
    const aliasCodes = getPlantAliasCodes(plant)
    return (
        <PlaceCard
            code={code}
            label={`Open plant ${code}${name ? ` — ${name}` : ''}`}
            mark={<ColocationMark plant={plant} />}
            onSelect={onSelect}
            subtitle={name || '—'}
            badge={
                <Badge tone={meta.tone} icon={meta.icon}>
                    {plantType}
                </Badge>
            }
            footer={<ManagersButton className="w-full justify-center" plant={plant} onManage={onManageManagers} />}
        >
            <PlaceCardField label="Region" value={region?.regionName || 'N/A'} />
            <PlaceCardField label="Region Code" value={region?.regionCode || '—'} />
            {aliasCodes.length > 0 && (
                <div className="col-span-2 flex flex-wrap items-center gap-1">
                    <span className="mr-1 text-xs font-medium text-text-secondary">Shares site with</span>
                    {aliasCodes.map((alias) => (
                        <Badge key={alias} tone="accent">
                            {alias}
                        </Badge>
                    ))}
                </div>
            )}
        </PlaceCard>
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
                <td className="font-medium max-md:min-w-40">{getPlantName(plant)}</td>
                <td className="text-text-secondary max-md:min-w-44">{region?.regionName || 'N/A'}</td>
                <td>
                    <Badge tone={meta.tone} icon={meta.icon}>
                        {plantType}
                    </Badge>
                </td>
                <td>
                    <ManagersButton plant={plant} onManage={setManagersEditPlant} />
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
                <EmptyState
                    icon="fa-industry"
                    title="No Plants Found"
                    action={
                        <button type="button" className="btn-primary" onClick={() => setShowAddSheet(true)}>
                            Add Plant
                        </button>
                    }
                >
                    {searchText ? 'No plants match your search criteria.' : 'There are no plants in the system yet.'}
                </EmptyState>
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
