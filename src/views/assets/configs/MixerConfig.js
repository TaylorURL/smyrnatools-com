import { MixerService } from '../../../services/mixers/MixerService'
import { getStatusDays } from '../../../utils/assets/AssetStatusUtility'
import CleanupUtility from '../../../utils/assets/CleanupUtility'
import { groupMixers } from '../../../utils/mixers/MixerGroupUtility'
import AssetStatsUtility from '../../../utils/statistics/AssetStatisticsUtility'
import { ValidationUtility } from '../../../utils/validations/ValidationUtility'
import VerifiedUtility from '../../../utils/verifications/VerifiedUtility'
import MixerAddView from '../../mixers/MixerAddView'
import MixerDetailView from '../../mixers/MixerDetailView'
import MixerListRow from '../../mixers/parts/MixerListRow'

const MixerConfig = {
    AddView: MixerAddView,

    DetailView: MixerDetailView,

    ListRow: MixerListRow,

    addButtonLabel: 'Add Mixer',

    addViewCallbackProp: 'onMixerAdded',

    addViewPassesOperators: true,

    addViewPassesPlants: true,

    attachIsVerified: (obj) => {
        if (!obj) return obj
        obj.isVerified = function () {
            return VerifiedUtility.isVerified(this.updatedLast, this.updatedAt, this.updatedBy)
        }
        return obj
    },

    channelName: 'mixers-realtime-changes',

    customSortComparators: {
        Driver: (a, b, { operators }) => {
            const aVal = operators?.find((op) => op.employeeId === a.assignedOperator)?.name || ''
            const bVal = operators?.find((op) => op.employeeId === b.assignedOperator)?.name || ''
            return aVal.localeCompare(bVal)
        },
        Plant: (a, b, { plants }) => {
            const aVal = plants?.find((p) => p.code === a.assignedPlant)?.name || a.assignedPlant
            const bVal = plants?.find((p) => p.code === b.assignedPlant)?.name || b.assignedPlant
            return String(aVal).localeCompare(String(bVal))
        },
        Status: (a, b) => {
            // Statuses sort in operational order: on the road first, then the
            // shop queue by sub-status, Retired last.
            const getStatusOrder = (item) => {
                if (item.status === 'Active') return 1
                if (item.status === 'Spare') return 2
                if (item.status === 'In Shop') {
                    if (item.shopStatus === 'ready_for_pickup') return 3
                    if (item.shopStatus === 'in_shop' || !item.shopStatus) return 4
                    if (item.shopStatus === 'waiting_for_shop') return 5
                    if (item.shopStatus === 'down_in_yard') return 6
                    if (item.shopStatus === 'third_party') return 7
                }
                if (item.status === 'Retired') return 8
                return 8
            }
            const aOrder = getStatusOrder(a)
            const bOrder = getStatusOrder(b)
            if (aOrder !== bOrder) return aOrder - bOrder
            // Within a status, the newest change sorts first. Retired trucks aren't sorted by days.
            if (
                ['Active', 'In Shop', 'Spare'].includes(a.status) &&
                ['Active', 'In Shop', 'Spare'].includes(b.status)
            ) {
                return (getStatusDays(a) ?? 0) - (getStatusDays(b) ?? 0)
            }
            return 0
        },
        'Truck #': (a, b) => (parseFloat(a.truckNumber) || 0) - (parseFloat(b.truckNumber) || 0),
        VIN: (a, b) => ValidationUtility.compareVINs(a.vinNumber, b.vinNumber),
        Verified: (a, b) => {
            const aVal = a.status === 'Retired' ? 0 : a.isVerified?.() ? 2 : 1
            const bVal = b.status === 'Retired' ? 0 : b.isVerified?.() ? 2 : 1
            return aVal - bVal
        }
    },

    defaultSortFields: { numberField: 'truckNumber', statusField: 'status' },

    detailIdProp: 'mixerId',

    duplicateChecks: [],

    emptyState: {
        addLabel: 'Add Mixer',
        icon: 'fa-truck',
        title: 'No Mixers Found'
    },

    exportConfig: {
        assetType: 'Mixer',
        identifierField: 'truckNumber'
    },

    fetchItems: (codes) => MixerService.fetchMixersWithDetails(codes),

    filterPersistence: {
        filterKey: 'mixerFilters',
        resetFnKey: 'resetMixerFilters',
        updateFnKey: 'updateMixerFilter'
    },

    getModalIdentifier: (item) => item.truckNumber || 'Unknown',

    groupItems: groupMixers,

    hasEmbeddedMode: true,

    hasFilterPersistence: true,

    hasOperatorAssignment: true,

    hasPotentialMatches: true,

    hasRecap: true,

    hasShopSubStatuses: true,

    hasTractorAssignment: false,

    hasVerification: true,

    hasVinSearch: true,

    historyType: 'mixer',

    icon: 'fa-truck',

    itemTypeLabel: 'Mixer',

    key: 'mixer',

    listConfig: {
        colWidths: ['11%', '10%', '20%', '18%', '9%', '9%', '9%', '9%', '5%'],
        columns: [{ key: 'truckNumber', label: 'Truck #' }],
        headerLabels: ['Truck #', 'Plant', 'Driver', 'Status', 'Hours', 'Issues', 'Comments', 'Verified', 'More']
    },

    operatorConfig: {
        assignedField: 'assignedOperator',
        position: 'Mixer Operator',
        positionLabel: 'Mixer'
    },

    pluralLabel: 'Mixers',

    postFetchCleanup: (items) => MixerService.cleanupNullOperators(items),

    primaryField: 'truckNumber',

    primaryLabel: 'Truck #',

    realtimeFieldMap: {
        assigned_operator: 'assignedOperator',
        assigned_plant: 'assignedPlant',
        cleanliness_rating: 'cleanlinessRating',
        hours: 'hours',
        last_chip_date: 'lastChipDate',
        last_service_date: 'lastServiceDate',
        make: 'make',
        model: 'model',
        shop_status: 'shopStatus',
        status: 'status',
        truck_number: 'truckNumber',
        updated_at: 'updatedAt',
        updated_by: 'updatedBy',
        updated_last: 'updatedLast',
        vin: 'vin',
        year: 'year'
    },

    recapConfig: {
        operatorPosition: 'Mixer Operator'
    },

    searchFields: (item, query, { operators, exactMatch }) => {
        const normalizedSearch = query.replace(/\s+/g, '')
        if (exactMatch) {
            return (item.truckNumber || '').toLowerCase() === normalizedSearch
        }
        const truckMatch = (item.truckNumber || '').toLowerCase().includes(normalizedSearch)
        const operatorMatch =
            item.assignedOperator &&
            operators
                ?.find((op) => op.employeeId === item.assignedOperator)
                ?.name.toLowerCase()
                .includes(normalizedSearch)
        const vinRaw = (item.vinNumber || item.vin || '').toLowerCase()
        const vinNoSpaces = vinRaw.replace(/\s+/g, '')
        const vinMatch = vinRaw.includes(query) || vinNoSpaces.includes(normalizedSearch)
        return truckMatch || operatorMatch || vinMatch
    },

    searchPlaceholder: 'Search by truck or operator...',

    selectsFullObject: false,

    service: MixerService,

    singularLabel: 'Mixer',

    sortMappings: {
        Cleanliness: 'cleanlinessRating',
        Comments: 'commentsCount',
        Driver: 'assignedOperator',
        Hours: 'hours',
        Issues: 'openIssuesCount',
        More: null,
        Plant: 'assignedPlant',
        Status: 'status',
        'Truck #': 'truckNumber',
        VIN: 'vinNumber',
        Verified: null
    },

    sortMenu: ['Truck #', 'Plant', 'Driver', 'Status', 'Hours', 'Issues', 'Comments', 'Cleanliness', 'VIN'],

    specialStatusFilters: {
        'At Shop': (item) => item.status === 'In Shop' && (item.shopStatus === 'in_shop' || !item.shopStatus),
        'Down In Yard': (item) => item.status === 'In Shop' && item.shopStatus === 'down_in_yard',
        'Not Verified': (item) => !item.isVerified?.() && item.status !== 'Retired',
        'Open Issues': (item) => Number(item.openIssuesCount || 0) > 0,
        'Past Due Service': (item) => AssetStatsUtility.isServiceOverdue(item.lastServiceDate),
        'Ready For Pickup': (item) => item.status === 'In Shop' && item.shopStatus === 'ready_for_pickup',
        'Third Party Work': (item) => item.status === 'In Shop' && item.shopStatus === 'third_party',
        Verified: (item) => item.isVerified?.(),
        'Waiting For Shop': (item) => item.status === 'In Shop' && item.shopStatus === 'waiting_for_shop'
    },

    statusOptions: [
        'All Statuses',
        'Active',
        'Spare',
        'In Shop',
        'At Shop',
        'Waiting For Shop',
        'Down In Yard',
        'Third Party Work',
        'Ready For Pickup',
        'Retired',
        'Past Due Service',
        'Verified',
        'Not Verified',
        'Open Issues'
    ],

    tableName: 'mixers',

    verification: {
        cleanupCheck: (items, operators) =>
            CleanupUtility.verificationCheck(items, MixerService.updateMixer, 'mixer', operators),
        getFieldValues: (item) => ({
            hours: item.hours != null ? String(item.hours) : '',
            lastChipDate: item.lastChipDate || null,
            lastServiceDate: item.lastServiceDate || null,
            make: item.make || '',
            model: item.model || '',
            vin: item.vin || item.vinNumber || '',
            year: item.year || ''
        }),
        getMissingFields: (item) => [
            ...(!item.vin || !ValidationUtility.isVIN(item.vin) ? ['VIN'] : []),
            ...(!item.make ? ['Make'] : []),
            ...(!item.model ? ['Model'] : []),
            ...(!item.year ? ['Year'] : [])
        ],
        hasHours: true,
        hasLastChipDate: true,
        isServiceOverdueFn: AssetStatsUtility.isServiceOverdue,
        itemType: 'mixer',
        updateFn: (id, updates) => MixerService.updateMixer(id, updates),
        verifyFn: (id) => MixerService.verifyMixer(id)
    },

    viewClassName: 'mixers-view',

    viewModeStorageKey: 'mixers_last_view_mode',

    vinSearchFn: (query) => MixerService.searchMixersByVinProcessed(query)
}

export default MixerConfig
