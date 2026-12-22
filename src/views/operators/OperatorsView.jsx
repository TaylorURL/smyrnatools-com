import React, { useEffect, useMemo, useState } from 'react'

import AssetListSkeleton from '../../components/assets/AssetListSkeleton'
import EmptyState from '../../components/layout/EmptyState'
import PageHeader from '../../components/layout/PageHeader'
import TabFadeIn from '../../components/layout/TabFadeIn'
import CommentModalSection from '../../components/sections/CommentModalSection'
import GridViewModeSection from '../../components/sections/GridViewModeSection'
import HistoryViewSection from '../../components/sections/HistoryViewSection'
import ListViewModeSection from '../../components/sections/ListViewModeSection'
import TopSection from '../../components/sections/TopSection'
import { PERSON_TABS } from '../../constants/people/PersonTabConstants'
import { SIDE_PANEL, SIDE_PANEL_MIN_WIDTH } from '../../constants/sections/TopSectionConstants'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import useIsWideViewport from '../../hooks/devices/useIsWideViewport'
import useOperatorsData from '../../hooks/operators/useOperatorsData'
import useOperatorsRealtime from '../../hooks/operators/useOperatorsRealtime'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { OperatorService } from '../../services/operators/OperatorService'
import { PlantService } from '../../services/plants/PlantService'
import { buildAssignedOperatorsSet, deriveFilteredOperators } from '../../utils/operators/OperatorFilterUtility'
import PersonStatisticsView from '../statistics/PersonStatisticsView'
import OperatorAddView from './OperatorAddView'
import OperatorDetailView from './OperatorDetailView'
import OperatorCard from './parts/OperatorCard'
import OperatorListRow from './parts/OperatorListRow'

const STATUS_FILTER_OPTIONS = [
    'All Statuses',
    'Active',
    'Light Duty',
    'Pending Start',
    'Training',
    'Terminated',
    'No Hire',
    'Trainer',
    'Not Trainer',
    'Unassigned Active'
]
const POSITION_FILTER_OPTIONS = ['All Positions', 'Mixer', 'Tractor']
const LIST_COLUMN_LABELS = ['Plant', 'Name', 'Phone', 'Status', 'Rating', 'Trainer', 'More']
const LIST_COLUMN_WIDTHS = ['10%', '24%', '14%', '14%', '12%', '14%', '12%']

const resolveInitialViewMode = ({ embedded, preferences }) => {
    if (embedded) return 'list'
    const opf = preferences.operatorFilters
    if (opf?.viewMode !== undefined && opf?.viewMode !== null) return opf.viewMode
    if (preferences.defaultViewMode !== undefined && preferences.defaultViewMode !== null) {
        return preferences.defaultViewMode
    }
    return localStorage.getItem('operators_last_view_mode') || 'grid'
}

/** The operator list or grid, with a statistics tab. `embedded` (from the dashboard) shows only the
 *  list and uses the caller's `initial*` filters instead of the saved ones. */
function OperatorsView({
    title = 'Operator Roster',
    onSelectOperator,
    initialStatusFilter,
    initialSelectedPlant,
    initialPositionFilter,
    embedded = false,
    initialSearch = '',
    exactMatch = false
}) {
    const { preferences, updateOperatorFilter, resetOperatorFilters } = usePreferences()
    /** Always opens on the list tab; the tab choice isn't saved. */
    const [activeTab, setActiveTab] = useState('list')
    const {
        operators,
        plants,
        trainers,
        mixers,
        tractors,
        regionPlantCodes,
        isLoading,
        setOperators,
        setRegionPlantCodes,
        fetchOperators,
        fetchAllData
    } = useOperatorsData(preferences.selectedRegion?.code)
    const opf = preferences.operatorFilters
    const [searchText, setSearchText] = useState(initialSearch || (embedded ? '' : opf?.searchText || ''))
    const [selectedPlant, setSelectedPlant] = useState(embedded ? '' : opf?.selectedPlant || '')
    const [statusFilter, setStatusFilter] = useState(embedded ? '' : opf?.statusFilter || '')
    const [positionFilter, setPositionFilter] = useState(embedded ? '' : opf?.positionFilter || '')
    const [viewMode, setViewMode] = useState(() => resolveInitialViewMode({ embedded, preferences }))
    const [sortKey, setSortKey] = useState('')
    const [sortDirection, setSortDirection] = useState('asc')
    const [showAddSheet, setShowAddSheet] = useState(false)
    const [showDetailView, setShowDetailView] = useState(false)
    const [selectedOperator, setSelectedOperator] = useState(null)
    const [showHistoryModal, setShowHistoryModal] = useState(false)
    const [selectedOperatorForHistory, setSelectedOperatorForHistory] = useState(null)
    const [showCommentModal, setShowCommentModal] = useState(false)
    const [modalOperatorId, setModalOperatorId] = useState(null)
    const [modalOperatorName, setModalOperatorName] = useState('')
    // On wide screens in list view, comments open in a side panel instead of a dialog.
    const isWideViewport = useIsWideViewport(SIDE_PANEL_MIN_WIDTH)
    const useSidePanel = !embedded && viewMode === 'list' && isWideViewport
    // Phones start on cards whatever was picked on a desktop, and their own choice isn't saved.
    const isMobile = useIsMobile()
    const [phoneViewMode, setPhoneViewMode] = useState(embedded ? 'list' : 'grid')
    const shownViewMode = isMobile ? phoneViewMode : viewMode

    useOperatorsRealtime(setOperators)

    useEffect(() => {
        if (initialSearch) {
            const timer = setTimeout(() => setSearchText(initialSearch), 100)
            return () => clearTimeout(timer)
        }
    }, [initialSearch])

    useEffect(() => {
        // Embedded mode uses the caller's filters, so don't restore the saved ones over them.
        if (embedded) return
        if (preferences.operatorFilters) {
            setSearchText(preferences.operatorFilters.searchText || '')
            setSelectedPlant(preferences.operatorFilters.selectedPlant || '')
            setStatusFilter(preferences.operatorFilters.statusFilter || '')
            setPositionFilter(preferences.operatorFilters.positionFilter || '')
            setViewMode(preferences.operatorFilters.viewMode || preferences.defaultViewMode || 'grid')
        }
    }, [embedded, preferences.operatorFilters, preferences.defaultViewMode])

    useEffect(() => {
        if (initialStatusFilter !== undefined) setStatusFilter(initialStatusFilter)
    }, [initialStatusFilter])

    useEffect(() => {
        if (initialSelectedPlant !== undefined) {
            const timeout = setTimeout(() => setSelectedPlant(initialSelectedPlant), 1000)
            return () => clearTimeout(timeout)
        }
    }, [initialSelectedPlant])

    useEffect(() => {
        if (initialPositionFilter !== undefined) {
            const timeout = setTimeout(() => setPositionFilter(initialPositionFilter), 1000)
            return () => clearTimeout(timeout)
        }
    }, [initialPositionFilter])

    useEffect(() => {
        let cancelled = false
        async function loadRegionPlants() {
            try {
                const codes = await PlantService.getAllowedPlantCodes(preferences.selectedRegion?.code)
                if (cancelled) return
                setRegionPlantCodes(codes)
                const sel = String(selectedPlant || '')
                    .trim()
                    .toUpperCase()
                if (sel && codes && !codes.has(sel)) {
                    setSelectedPlant('')
                    updateOperatorFilter('selectedPlant', '')
                }
            } catch {
                if (!cancelled) setRegionPlantCodes(null)
            }
        }
        loadRegionPlants()
        return () => {
            cancelled = true
        }
    }, [preferences.selectedRegion?.code, selectedPlant, updateOperatorFilter, setRegionPlantCodes])

    useEffect(() => {
        if (selectedPlant && plants.length > 0 && !plants.some((p) => p.plantCode === selectedPlant)) {
            setSelectedPlant('')
            updateOperatorFilter('selectedPlant', '')
        }
    }, [plants, selectedPlant, updateOperatorFilter])

    const reloadAll = async () => {
        await fetchAllData()
    }

    const duplicateNamesSet = useMemo(() => OperatorService.getDuplicateNames(operators), [operators])
    const assignedOperatorsSet = useMemo(
        () => buildAssignedOperatorsSet({ mixers, positionFilter, selectedPlant, tractors }),
        [mixers, tractors, selectedPlant, positionFilter]
    )
    const filteredOperators = useMemo(
        () =>
            deriveFilteredOperators({
                assignedOperatorsSet,
                exactMatch,
                operators,
                positionFilter,
                regionPlantCodes,
                searchText,
                selectedPlant,
                sortDirection,
                sortKey,
                statusFilter,
                trainers
            }),
        [
            operators,
            searchText,
            exactMatch,
            selectedPlant,
            regionPlantCodes,
            statusFilter,
            positionFilter,
            assignedOperatorsSet,
            sortKey,
            sortDirection,
            trainers
        ]
    )

    const handleSelectOperator = (operator) => {
        setSelectedOperator(operator)
        if (onSelectOperator) onSelectOperator(operator.employeeId)
        else setShowDetailView(true)
    }

    const handleViewModeChange = (mode) => {
        if (viewMode === mode) {
            setViewMode(null)
            updateOperatorFilter('viewMode', null)
            localStorage.removeItem('operators_last_view_mode')
        } else {
            setViewMode(mode)
            updateOperatorFilter('viewMode', mode)
            localStorage.setItem('operators_last_view_mode', mode)
        }
    }

    const handleHeaderClick = (label) => {
        if (sortKey === label) setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
        else {
            setSortKey(label)
            setSortDirection('asc')
        }
    }

    const handleResetFilters = () => {
        const currentViewMode = viewMode
        setSearchText('')
        setSelectedPlant('')
        setStatusFilter('')
        setPositionFilter('')
        resetOperatorFilters({ currentViewMode, keepViewMode: true })
    }

    const hasActiveFilters = Boolean(
        searchText || selectedPlant || (statusFilter && statusFilter !== 'All Statuses') || positionFilter
    )

    const openCommentModalFor = (operator) => {
        setModalOperatorId(operator.employeeId)
        setModalOperatorName(operator.name)
        setShowCommentModal(true)
    }
    const openHistoryModalFor = (operator) => {
        setSelectedOperatorForHistory(operator)
        setShowHistoryModal(true)
    }

    /** The tab bar under the header; embedded mode has none. */
    const renderTabHeader = () =>
        embedded ? null : (
            <PageHeader title={title} tabs={PERSON_TABS} activeTab={activeTab} onTabChange={setActiveTab} />
        )

    if (!embedded && activeTab === 'statistics') {
        return (
            <div className="flex flex-col h-full operators-view">
                {renderTabHeader()}
                <TabFadeIn animationKey="operators-statistics" className="flex-1 min-h-0 flex flex-col">
                    <PersonStatisticsView kind="operators" title={title} />
                </TabFadeIn>
            </div>
        )
    }

    return (
        <div
            className={`global-dashboard-container dashboard-container global-flush-top flush-top operators-view animate-fade-in-fast${showDetailView && selectedOperator ? ' detail-open' : ''}`}
        >
            {renderTabHeader()}
            {showDetailView && selectedOperator && (
                <OperatorDetailView
                    operatorId={selectedOperator.employeeId}
                    onClose={() => {
                        setShowDetailView(false)
                        fetchOperators()
                    }}
                    onScheduledOffSaved={reloadAll}
                    allowedPlantCodes={regionPlantCodes}
                />
            )}
            {!showDetailView && (
                <>
                    <div className="flex w-full max-w-full">
                        <div className="flex-1 min-w-0">
                            <TopSection
                                isLoading={isLoading}
                                title={null}
                                addButtonLabel="Add Operator"
                                onAddClick={() => setShowAddSheet(true)}
                                searchInput={searchText}
                                onSearchInputChange={(value) => {
                                    setSearchText(value)
                                    updateOperatorFilter('searchText', value)
                                }}
                                onClearSearch={() => {
                                    setSearchText('')
                                    updateOperatorFilter('searchText', '')
                                }}
                                searchPlaceholder="Search by name or ID..."
                                viewMode={shownViewMode}
                                onViewModeChange={isMobile ? setPhoneViewMode : handleViewModeChange}
                                plants={plants.map((p) => ({ plantCode: p.plantCode, plantName: p.plantName }))}
                                regionPlantCodes={regionPlantCodes}
                                selectedPlant={selectedPlant}
                                onSelectedPlantChange={(value) => {
                                    setSelectedPlant(value)
                                    updateOperatorFilter('selectedPlant', value)
                                }}
                                statusFilter={statusFilter}
                                statusOptions={STATUS_FILTER_OPTIONS}
                                onStatusFilterChange={(value) => {
                                    setStatusFilter(value)
                                    updateOperatorFilter('statusFilter', value)
                                }}
                                positionFilter={positionFilter}
                                positionOptions={POSITION_FILTER_OPTIONS}
                                onPositionFilterChange={(value) => {
                                    setPositionFilter(value)
                                    updateOperatorFilter('positionFilter', value)
                                }}
                                showReset={hasActiveFilters}
                                onReset={handleResetFilters}
                                hidePlantFilter={plants.length === 0}
                            />
                            {isLoading ? (
                                <AssetListSkeleton viewMode={shownViewMode} columnCount={LIST_COLUMN_LABELS.length} />
                            ) : filteredOperators.length === 0 ? (
                                <EmptyState
                                    icon="fa-users"
                                    title="No Operators Found"
                                    action={
                                        <button
                                            type="button"
                                            className="btn-primary"
                                            onClick={() => setShowAddSheet(true)}
                                        >
                                            Add Operator
                                        </button>
                                    }
                                >
                                    {hasActiveFilters
                                        ? 'No operators match your search criteria.'
                                        : 'There are no operators in the system yet.'}
                                </EmptyState>
                            ) : shownViewMode === 'grid' ? (
                                <GridViewModeSection
                                    filteredItems={filteredOperators}
                                    handleSelectItem={handleSelectOperator}
                                    cardComponent={OperatorCard}
                                    itemPropName="operator"
                                    getCardProps={(operator) => {
                                        const trainerObj = trainers.find(
                                            (t) => t.employeeId === operator.assignedTrainer
                                        )
                                        return {
                                            isDuplicateName: duplicateNamesSet.has(
                                                (operator.name || '').trim().toLowerCase()
                                            ),
                                            trainerName: trainerObj ? trainerObj.name : ''
                                        }
                                    }}
                                />
                            ) : (
                                <ListViewModeSection
                                    colWidths={LIST_COLUMN_WIDTHS}
                                    items={filteredOperators}
                                    labels={LIST_COLUMN_LABELS}
                                    onSort={handleHeaderClick}
                                    pinnedColumn={1}
                                    renderRow={(operator) => {
                                        const trainerObj = trainers.find(
                                            (t) => t.employeeId === operator.assignedTrainer
                                        )
                                        return (
                                            <OperatorListRow
                                                key={operator.employeeId}
                                                operator={operator}
                                                onSelect={handleSelectOperator}
                                                onOpenComments={openCommentModalFor}
                                                onOpenHistory={openHistoryModalFor}
                                                duplicate={duplicateNamesSet.has(
                                                    (operator.name || '').trim().toLowerCase()
                                                )}
                                                trainerName={trainerObj ? trainerObj.name : ''}
                                            />
                                        )
                                    }}
                                    sortDirection={sortDirection}
                                    sortKey={sortKey}
                                />
                            )}
                        </div>
                        {useSidePanel && showCommentModal && modalOperatorId && (
                            <aside className={SIDE_PANEL}>
                                <CommentModalSection
                                    displayMode="panel"
                                    itemId={modalOperatorId}
                                    itemNumber={modalOperatorName}
                                    itemType="Operator"
                                    onClose={() => {
                                        setShowCommentModal(false)
                                        fetchOperators(regionPlantCodes)
                                    }}
                                    service={OperatorService}
                                />
                            </aside>
                        )}
                    </div>
                    {showAddSheet && (
                        <OperatorAddView
                            onClose={() => setShowAddSheet(false)}
                            onOperatorAdded={() => fetchOperators()}
                            trainers={trainers}
                            plants={plants}
                            operators={operators}
                            allowedPlantCodes={regionPlantCodes}
                        />
                    )}
                    {showHistoryModal && selectedOperatorForHistory && (
                        <HistoryViewSection
                            item={selectedOperatorForHistory}
                            type="operator"
                            onClose={() => setShowHistoryModal(false)}
                        />
                    )}
                    {!useSidePanel && showCommentModal && modalOperatorId && (
                        <CommentModalSection
                            itemId={modalOperatorId}
                            itemNumber={modalOperatorName}
                            itemType="Operator"
                            onClose={() => {
                                setShowCommentModal(false)
                                fetchOperators(regionPlantCodes)
                            }}
                            service={OperatorService}
                        />
                    )}
                </>
            )}
        </div>
    )
}

export default OperatorsView
