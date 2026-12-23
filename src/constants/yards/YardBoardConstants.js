/** The statuses a plant's tags are grouped by, in order. `word` is the group's heading; the first
 *  group has none, since the plant's heading already counts it. */
export const YARD_GROUPS = [
    { status: 'Active', word: '' },
    { status: 'Stationary', word: 'Stationary' },
    { status: 'Spare', word: 'Spare' },
    { status: 'In Shop', word: 'In Shop' },
    { status: 'Retired', word: 'Retired' }
]

/** A truck in the shop shows how long it has been there from this many days on. */
export const SHOP_DAYS_SHOWN_FROM = 4

/** What a tag can be marked with, and the switch that lights every tag carrying the mark. `needs`
 *  names the field of a fleet type that the mark depends on. */
export const YARD_MARKS = [
    { icon: '', id: 'shop', label: 'In Shop', test: (tag) => tag.status === 'In Shop' },
    {
        icon: 'fa-user-slash',
        id: 'driver',
        label: 'No Driver',
        needs: 'driverPosition',
        test: (tag) => tag.driverMissing,
        tone: 'text-status-warning'
    },
    {
        icon: '',
        id: 'unverified',
        label: 'Not Verified',
        needs: 'verified',
        test: (tag) => tag.unverified
    },
    {
        icon: 'fa-oil-can',
        id: 'service',
        label: 'Service Overdue',
        needs: 'service',
        test: (tag) => tag.serviceOverdue,
        tone: 'text-text-secondary'
    },
    {
        icon: 'fa-tools',
        id: 'issues',
        label: 'Open Issues',
        needs: 'issues',
        test: (tag) => tag.issues > 0 && tag.status !== 'Retired',
        tone: 'text-status-danger'
    }
]

/** What the board needs to know about each fleet type. `running` is the word for its Active
 *  trucks. `numberKey` is the field that names one. */
export const YARD_FLEETS = {
    equipment: { issues: true, label: 'Equipment', numberKey: 'identifyingNumber', running: 'Active', service: true },
    mixers: {
        driverPosition: 'Mixer Operator',
        issues: true,
        label: 'Mixers',
        numberKey: 'truckNumber',
        running: 'Running',
        service: true,
        shopStages: true,
        verified: true
    },
    pickups: { issues: true, label: 'Pickup Trucks', named: true, numberKey: 'assigned', running: 'Active' },
    tractors: {
        driverPosition: 'Tractor Operator',
        issues: true,
        label: 'Tractors',
        numberKey: 'truckNumber',
        running: 'Running',
        service: true,
        verified: true
    },
    trailers: { issues: true, label: 'Trailers', numberKey: 'identifyingNumber', running: 'Active', service: true }
}

/** The fleet types a region has, in order. Aggregate regions run no mixers. */
export const fleetKeysFor = (isAggregate) =>
    ['mixers', 'tractors', 'trailers', 'equipment', 'pickups'].filter((key) => !(isAggregate && key === 'mixers'))
