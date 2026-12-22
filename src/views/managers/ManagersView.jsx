import React, { useCallback, useEffect, useState } from 'react'

import AssetListSkeleton from '../../components/assets/AssetListSkeleton'
import Badge from '../../components/badges/Badge'
import PageHeader from '../../components/layout/PageHeader'
import TabFadeIn from '../../components/layout/TabFadeIn'
import GridViewModeSection from '../../components/sections/GridViewModeSection'
import ListViewModeSection from '../../components/sections/ListViewModeSection'
import TopSection from '../../components/sections/TopSection'
import { PERSON_TABS } from '../../constants/people/PersonTabConstants'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { PlantService } from '../../services/plants/PlantService'
import { UserService } from '../../services/users/UserService'
import { formatCentralCalendarDate } from '../../utils/plans/PlanUtility'
import { getRoleColor } from '../../utils/roles/RoleColorUtility'
import PersonStatisticsView from '../statistics/PersonStatisticsView'
import ManagerDetailView from './ManagerDetailView'
import ManagerCard from './parts/ManagerCard'

const LIST_COLUMN_LABELS = ['Plant', 'Email', 'First Name', 'Last Name', 'Role', 'Last Login']
const LIST_COLUMN_WIDTHS = ['10%', '23%', '14%', '14%', '17%', '22%']

/** Managers in the selected region's plants (Home Office sees all). With `onSelectManager`, a pick
 *  goes to the caller instead of opening details. */
function ManagersView({ title = 'Managers', onSelectManager }) {
    const { preferences, updateManagerFilter, resetManagerFilters } = usePreferences()
    /** Always opens on the list tab; the tab choice isn't saved. */
    const [activeTab, setActiveTab] = useState('list')
    const [managers, setManagers] = useState([])
    const [plants, setPlants] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [searchText, setSearchText] = useState(preferences.managerFilters?.searchText || '')
    const [selectedPlant, setSelectedPlant] = useState(preferences.managerFilters?.selectedPlant || '')
    const [roleFilter, setRoleFilter] = useState(preferences.managerFilters?.roleFilter || '')
    const [showDetailView, setShowDetailView] = useState(false)
    const [selectedManager, setSelectedManager] = useState(null)
    const [, setCurrentUserId] = useState(null)
    const [availableRoles, setAvailableRoles] = useState([])
    const [viewMode, setViewMode] = useState(() => {
        if (preferences.managerFilters?.viewMode !== undefined && preferences.managerFilters?.viewMode !== null)
            return preferences.managerFilters.viewMode
        if (preferences.defaultViewMode !== undefined && preferences.defaultViewMode !== null)
            return preferences.defaultViewMode
        const lastUsed = localStorage.getItem('managers_last_view_mode')
        return lastUsed || 'grid'
    })
    // Phones start on cards whatever was picked on a desktop, and their own choice isn't saved.
    const isMobile = useIsMobile()
    const [phoneViewMode, setPhoneViewMode] = useState('grid')
    const shownViewMode = isMobile ? phoneViewMode : viewMode
    const [regionPlantCodes, setRegionPlantCodes] = useState(null)
    const [sortKey, setSortKey] = useState('')
    const [sortDirection, setSortDirection] = useState('asc')
    const sortMappings = {
        Email: 'email',
        'First Name': 'firstName',
        'Last Login': 'lastLoginAt',
        'Last Name': 'lastName',
        Plant: 'plantCode',
        Role: 'roleName'
    }
    useEffect(() => {
        async function fetchCurrentUser() {
            const user = await UserService.getCurrentUser()
            if (user) setCurrentUserId(user.id)
        }
        fetchCurrentUser()
    }, [])
    const fetchAllData = useCallback(async function fetchAllData() {
        setIsLoading(true)
        try {
            await Promise.all([fetchManagers(), fetchPlants(), fetchRoles()])
        } catch (e) {
            console.error('Failed to fetch managers data:', e)
        } finally {
            setIsLoading(false)
        }
    }, [])
    useEffect(() => {
        fetchAllData()
    }, [fetchAllData])
    useEffect(() => {
        if (preferences.managerFilters) {
            setSearchText(preferences.managerFilters.searchText || '')
            setSelectedPlant(preferences.managerFilters.selectedPlant || '')
            setRoleFilter(preferences.managerFilters.roleFilter || '')
            setViewMode(preferences.managerFilters.viewMode || preferences.defaultViewMode || 'grid')
        }
    }, [preferences.managerFilters, preferences.defaultViewMode])
    useEffect(() => {
        if (preferences.managerFilters?.viewMode !== undefined && preferences.managerFilters?.viewMode !== null)
            setViewMode(preferences.managerFilters.viewMode)
        else if (preferences.defaultViewMode !== undefined && preferences.defaultViewMode !== null)
            setViewMode(preferences.defaultViewMode)
        else {
            const lastUsed = localStorage.getItem('managers_last_view_mode')
            if (lastUsed) setViewMode(lastUsed)
        }
    }, [preferences.managerFilters?.viewMode, preferences.defaultViewMode])
    useEffect(() => {
        const code = preferences.selectedRegion?.code || ''
        let cancelled = false
        async function loadRegionPlants() {
            try {
                const codes = await PlantService.getAllowedPlantCodes(code)
                if (cancelled) return
                setRegionPlantCodes(codes)
                const sel = String(selectedPlant || '')
                    .trim()
                    .toUpperCase()
                if (sel && codes && !codes.has(sel)) {
                    setSelectedPlant('')
                    updateManagerFilter('selectedPlant', '')
                }
            } catch (e) {
                console.error('Failed to load region plant codes:', e)
                setRegionPlantCodes(new Set())
            }
        }
        loadRegionPlants()
        return () => {
            cancelled = true
        }
    }, [preferences.selectedRegion?.code, selectedPlant, updateManagerFilter])
    function handleViewModeChange(mode) {
        if (viewMode === mode) {
            setViewMode(null)
            updateManagerFilter('viewMode', null)
            localStorage.removeItem('managers_last_view_mode')
        } else {
            setViewMode(mode)
            updateManagerFilter('viewMode', mode)
            localStorage.setItem('managers_last_view_mode', mode)
        }
    }
    function handleHeaderClick(label) {
        if (sortKey === label) {
            setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        } else {
            setSortKey(label)
            setSortDirection('asc')
        }
    }
    /** If loading fails, shows the last good list if it is under an hour old. */
    async function fetchManagers() {
        try {
            const managersData = await UserService.getAllUsersWithProfilesAndRoles()
            setManagers(managersData)
            localStorage.setItem('cachedManagers', JSON.stringify(managersData))
            localStorage.setItem('cachedManagersDate', new Date().toISOString())
        } catch (e) {
            console.error('Failed to fetch managers, falling back to cache:', e)
            const cachedData = localStorage.getItem('cachedManagers')
            const cacheDate = localStorage.getItem('cachedManagersDate')
            if (cachedData && cacheDate && new Date(cacheDate).getTime() > new Date().getTime() - 3600000)
                setManagers(JSON.parse(cachedData))
        }
    }
    async function fetchPlants() {
        try {
            const data = await PlantService.fetchPlants()
            setPlants(data)
        } catch (e) {
            console.error('Failed to fetch plants for managers view:', e)
        }
    }
    async function fetchRoles() {
        try {
            const data = await UserService.getAllRoles()
            setAvailableRoles(data)
        } catch (e) {
            console.error('Failed to fetch roles:', e)
            setAvailableRoles([])
        }
    }
    // Default sort: highest role weight first, then alphabetically by last/first name.
    const filteredManagers = managers
        .filter((manager) => {
            const matchesSearch =
                !searchText.trim() ||
                `${manager.firstName} ${manager.lastName}`.toLowerCase().includes(searchText.toLowerCase()) ||
                manager.email.toLowerCase().includes(searchText.toLowerCase())
            const matchesPlant = !selectedPlant || selectedPlant === 'All' || manager.plantCode === selectedPlant
            const matchesRole =
                !roleFilter || (manager.roleName && manager.roleName.toLowerCase() === roleFilter.toLowerCase())
            const regionType = preferences.selectedRegion?.type
            const matchesRegion =
                regionType === 'Office' ||
                !regionPlantCodes ||
                regionPlantCodes.size === 0 ||
                regionPlantCodes.has(
                    String(manager.plantCode || '')
                        .trim()
                        .toUpperCase()
                )
            return matchesSearch && matchesPlant && matchesRole && matchesRegion
        })
        .sort((a, b) => {
            if (!sortKey) {
                return (
                    b.roleWeight - a.roleWeight ||
                    `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`)
                )
            }
            const prop = sortMappings[sortKey]
            if (!prop) return 0
            let aVal = a[prop]
            let bVal = b[prop]
            if (typeof aVal === 'number' && typeof bVal === 'number') {
                return sortDirection === 'asc' ? aVal - bVal : bVal - aVal
            } else {
                aVal = String(aVal || '').toLowerCase()
                bVal = String(bVal || '').toLowerCase()
                if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
                if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
                return 0
            }
        })
    const getPlantName = (plantCode) => {
        const plant = plants.find((p) => p.plantCode === plantCode)
        return plant ? plant.plantName : plantCode || 'No Plant'
    }
    const handleSelectManager = (manager) => {
        setSelectedManager(manager)
        onSelectManager ? onSelectManager(manager.id) : setShowDetailView(true)
    }
    const statusOptions = ['All Roles', ...availableRoles.map((r) => r.name)]
    const statusFilterValue = roleFilter ? roleFilter : 'All Roles'
    const showReset = searchText || selectedPlant || roleFilter
    const isOfficeRegion = preferences.selectedRegion?.type === 'Office'

    const renderTabHeader = () => (
        <PageHeader title={title} tabs={PERSON_TABS} activeTab={activeTab} onTabChange={setActiveTab} />
    )

    if (activeTab === 'statistics') {
        return (
            <div className="flex flex-col h-full managers-view">
                {renderTabHeader()}
                <TabFadeIn animationKey="managers-statistics" className="flex-1 min-h-0 flex flex-col">
                    <PersonStatisticsView kind="managers" title={title} />
                </TabFadeIn>
            </div>
        )
    }

    return (
        <>
            <div
                className={`global-dashboard-container dashboard-container global-flush-top flush-top managers-view animate-fade-in-fast${showDetailView && selectedManager ? ' detail-open' : ''}`}
            >
                {renderTabHeader()}
                {showDetailView && selectedManager ? (
                    <ManagerDetailView
                        managerId={selectedManager.id}
                        onClose={() => {
                            setShowDetailView(false)
                            fetchManagers()
                        }}
                    />
                ) : (
                    <>
                        <TopSection
                            isLoading={isLoading}
                            title={null}
                            searchInput={searchText}
                            onSearchInputChange={(v) => {
                                setSearchText(v)
                                updateManagerFilter('searchText', v)
                            }}
                            onClearSearch={() => {
                                setSearchText('')
                                updateManagerFilter('searchText', '')
                            }}
                            searchPlaceholder="Search by name or email..."
                            viewMode={shownViewMode}
                            onViewModeChange={isMobile ? setPhoneViewMode : handleViewModeChange}
                            plants={plants.map((p) => ({ plantCode: p.plantCode, plantName: p.plantName }))}
                            regionPlantCodes={regionPlantCodes}
                            isOfficeRegion={isOfficeRegion}
                            selectedPlant={selectedPlant}
                            onSelectedPlantChange={(v) => {
                                setSelectedPlant(v)
                                updateManagerFilter('selectedPlant', v)
                            }}
                            statusFilter={statusFilterValue}
                            statusOptions={statusOptions}
                            onStatusFilterChange={(v) => {
                                const val = v === 'All Roles' ? '' : v
                                setRoleFilter(val)
                                updateManagerFilter('roleFilter', val)
                            }}
                            showReset={showReset}
                            onReset={() => {
                                const currentViewMode = viewMode
                                setSearchText('')
                                setSelectedPlant('')
                                setRoleFilter('')
                                resetManagerFilters?.({ currentViewMode, keepViewMode: true })
                            }}
                        />
                        {isLoading ? (
                            <AssetListSkeleton viewMode={shownViewMode} columnCount={LIST_COLUMN_LABELS.length} />
                        ) : filteredManagers.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                                <div className="w-20 h-20 bg-bg-tertiary rounded-full flex items-center justify-center mb-6">
                                    <i className="fas fa-user-tie text-3xl text-text-tertiary"></i>
                                </div>
                                <h3 className="text-xl font-bold text-text-primary mb-2">No Managers Found</h3>
                                <p className="text-text-secondary mb-6 max-w-md">
                                    {searchText || selectedPlant || roleFilter
                                        ? 'No managers match your search criteria.'
                                        : 'There are no managers in the system yet.'}
                                </p>
                            </div>
                        ) : shownViewMode === 'grid' ? (
                            <GridViewModeSection
                                filteredItems={filteredManagers}
                                handleSelectItem={handleSelectManager}
                                cardComponent={ManagerCard}
                                itemPropName="manager"
                                getCardProps={(manager) => ({
                                    plantName: getPlantName(manager.plantCode)
                                })}
                            />
                        ) : (
                            <ListViewModeSection
                                colWidths={LIST_COLUMN_WIDTHS}
                                items={filteredManagers}
                                labels={LIST_COLUMN_LABELS}
                                onSort={handleHeaderClick}
                                renderRow={(manager) => (
                                    <tr key={manager.id} onClick={() => handleSelectManager(manager)}>
                                        <td>{manager.plantCode || '\u2014'}</td>
                                        <td className="font-semibold">{manager.email || '\u2014'}</td>
                                        <td className="text-text-secondary">{manager.firstName || '\u2014'}</td>
                                        <td className="text-text-secondary">{manager.lastName || '\u2014'}</td>
                                        <td className="text-text-secondary">
                                            {manager.roleName ? (
                                                <Badge variant="custom" bg={getRoleColor(manager)} size="sm">
                                                    {manager.roleName}
                                                </Badge>
                                            ) : (
                                                '\u2014'
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap tabular-nums text-text-secondary">
                                            {manager.lastLoginAt
                                                ? formatCentralCalendarDate(manager.lastLoginAt, {
                                                      day: 'numeric',
                                                      month: 'short',
                                                      year: 'numeric'
                                                  })
                                                : 'Never'}
                                        </td>
                                    </tr>
                                )}
                                sortDirection={sortDirection}
                                sortKey={sortKey}
                            />
                        )}
                    </>
                )}
            </div>
        </>
    )
}
export default ManagersView
