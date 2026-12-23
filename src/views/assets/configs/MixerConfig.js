import { MixerService } from '../../../services/mixers/MixerService'
import CleanupUtility from '../../../utils/assets/CleanupUtility'
import { DateUtility } from '../../../utils/dates/DateUtility'
import AssetStatsUtility from '../../../utils/statistics/AssetStatisticsUtility'
import { ValidationUtility } from '../../../utils/validations/ValidationUtility'
import VerifiedUtility from '../../../utils/verifications/VerifiedUtility'
import MixerAddView from '../../mixers/MixerAddView'
import MixerDetailView from '../../mixers/MixerDetailView'

const MixerConfig = {
    AddView: MixerAddView,

    DetailView: MixerDetailView,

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
        Operator: (a, b, { operators }) => {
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
                const aDate = a.statusChangedAt
                const bDate = b.statusChangedAt
                const aDays = aDate ? Math.floor((Date.now() - new Date(aDate).getTime()) / 86400000) : 0
                const bDays = bDate ? Math.floor((Date.now() - new Date(bDate).getTime()) / 86400000) : 0
                return aDays - bDays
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

    gridCardFields: [
        { getValue: (_item, ctx) => ctx.plantName || '---', label: 'Plant' },
        {
            getValue: (item) => DateUtility.formatDay(item.lastServiceDate) || 'Unknown',
            isOverdue: (item) => AssetStatsUtility.isServiceOverdue(item.lastServiceDate),
            label: 'Last Service'
        },
        {
            getValue: (item) => item.cleanlinessRating || 0,
            getWarning: (item) =>
                item.cleanlinessRating && item.cleanlinessRating < 3 && item.status !== 'Retired' ? 'Dirty' : null,
            label: 'Cleanliness',
            type: 'stars'
        },
        {
            getValue: (item) =>
                typeof item.hours === 'number' && Number.isFinite(item.hours)
                    ? item.hours.toLocaleString()
                    : 'Not Recorded',
            label: 'Hours'
        },
        {
            getValue: (item) => DateUtility.formatDay(item.lastChipDate) || 'Unknown',
            isOverdue: (item) => AssetStatsUtility.isServiceOverdue(item.lastChipDate, 90),
            label: 'Last Chip'
        }
    ],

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
        colWidths: ['10%', '9%', '13%', '20%', '10%', '7%', '13%', '8%', '10%'],
        columns: [
            { key: 'assignedPlant', label: 'Plant', type: 'plant' },
            { copyTitle: 'Copy truck number', key: 'truckNumber', label: 'Truck #', type: 'truckNumber' },
            {
                getDisplayStatus: (item) => {
                    if (item.status !== 'In Shop') return item.status
                    switch (item.shopStatus) {
                        case 'down_in_yard':
                            return 'Down In Yard'
                        case 'waiting_for_shop':
                            return 'Waiting For Shop'
                        case 'third_party':
                            return 'Third Party Work'
                        case 'ready_for_pickup':
                            return 'Ready For Pickup'
                        case 'in_shop':
                        default:
                            return 'At Shop'
                    }
                },
                key: 'status',
                label: 'Status',
                type: 'status'
            },
            {
                key: 'assignedOperator',
                label: 'Operator',
                lookupField: 'assignedOperator',
                type: 'operator'
            },
            {
                dirtyWarning: true,
                key: 'cleanlinessRating',
                label: 'Cleanliness',
                naForRetired: true,
                ratingField: 'cleanlinessRating',
                type: 'stars'
            },
            {
                getValue: (item) =>
                    typeof item.hours === 'number' && Number.isFinite(item.hours) ? item.hours.toLocaleString() : null,
                key: 'hours',
                label: 'Hours',
                type: 'number'
            },
            {
                getValue: (item) => item.vinNumber || item.vin,
                key: 'vin',
                label: 'VIN',
                type: 'vin'
            },
            { key: 'verified', label: 'Verified', type: 'verified' },
            { key: '_actions', label: 'More', type: 'actions' }
        ],
        headerLabels: ['Plant', 'Truck #', 'Status', 'Operator', 'Cleanliness', 'Hours', 'VIN', 'Verified', 'More']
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

    quickFilters: [
        {
            id: 'all',
            label: 'All',
            matches: (item, statusFilter) => item.status !== 'Retired' || statusFilter === 'Retired'
        },
        { id: 'in-shop', label: 'In Shop', matches: (item) => item.status === 'In Shop' },
        {
            id: 'no-driver',
            label: 'No Driver',
            matches: (item) => !item.assignedOperator && item.status === 'Active'
        },
        {
            id: 'not-verified',
            label: 'Not Verified',
            matches: (item) => !item.isVerified?.() && item.status !== 'Retired'
        },
        {
            id: 'service-overdue',
            label: 'Service Overdue',
            matches: (item) => item.status !== 'Retired' && AssetStatsUtility.isServiceOverdue(item.lastServiceDate)
        },
        {
            describe: (items) => {
                const issues = items.reduce((sum, item) => sum + Number(item.openIssuesCount || 0), 0)
                return `${items.length} ${items.length === 1 ? 'Truck' : 'Trucks'}, ${issues} Open ${issues === 1 ? 'Issue' : 'Issues'}`
            },
            id: 'has-issues',
            label: 'Has Issues',
            matches: (item) => item.status !== 'Retired' && Number(item.openIssuesCount || 0) > 0
        },
        { id: 'retired', label: 'Retired', matches: (item) => item.status === 'Retired' }
    ],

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
        Hours: 'hours',
        More: null,
        Operator: 'assignedOperator',
        Plant: 'assignedPlant',
        Status: 'status',
        'Truck #': 'truckNumber',
        VIN: 'vinNumber',
        Verified: null
    },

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
