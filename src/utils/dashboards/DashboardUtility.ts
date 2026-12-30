/** Dashboard math. The slim mappers keep only the fields the dashboard reads, since it stores every
 *  asset in sessionStorage, and accept camelCase or snake_case so nothing later has to. */

interface BaseAsset {
    assignedPlant?: string
    createdAt?: string
    created_at?: string
    id: string
    plantCode?: string
    status?: string
    truck_number?: string
    truckNumber?: string
    [key: string]: unknown
}

interface VehicleAsset extends BaseAsset {
    assignedOperator?: string
    lastServiceDate?: string
    truckNumber?: string
    updatedAt?: string
    updatedBy?: string
    updatedLast?: string
    vin?: string
}

interface MixerAsset extends VehicleAsset {
    cleanliness_rating?: number
    cleanlinessRating?: number
    down_in_yard?: boolean
    downInYard?: boolean
}

interface TractorAsset extends VehicleAsset {
    freight?: string
}

interface TrailerAsset extends BaseAsset {
    asset_number?: string
    lastServiceDate?: string
    trailerNumber?: string
    trailerType?: string
    trailer_number?: string
    trailer_type?: string
}

interface EquipmentAsset extends BaseAsset {
    asset_number?: string
    identifyingNumber?: string
    identifying_number?: string
    lastServiceDate?: string
}

interface OperatorRecord {
    employeeId?: string
    id: string
    plantCode?: string
    position?: string
    status?: string
}

interface ShopAssetResult {
    daysInShop: number
    downInYard: boolean
    enteredShop: string
    id: string
    identifier: string
    plantCode: string | undefined
    type: string
}

interface AICacheEntry {
    summary: string
    timestamp: number
}

const AI_CACHE_KEY = 'srm_plant_ai_summaries'
const MS_PER_DAY = 86400000

const resolvePlantCode = (asset: BaseAsset): string | undefined => asset.assignedPlant || asset.plantCode
const resolveTruckNumber = (asset: BaseAsset): string => asset.truckNumber || asset.truck_number || ''

const BASE_ASSET_FIELDS = (asset: BaseAsset) => ({
    id: asset.id,
    plantCode: resolvePlantCode(asset),
    status: asset.status
})

const VEHICLE_FIELDS = (asset: VehicleAsset) => ({
    assignedOperator: asset.assignedOperator,
    assignedPlant: resolvePlantCode(asset),
    lastServiceDate: asset.lastServiceDate,
    truckNumber: resolveTruckNumber(asset),
    updatedAt: asset.updatedAt,
    updatedBy: asset.updatedBy,
    updatedLast: asset.updatedLast,
    vin: asset.vin || ''
})

const slimMixer = (asset: MixerAsset) => ({
    ...BASE_ASSET_FIELDS(asset),
    ...VEHICLE_FIELDS(asset),
    cleanlinessRating: asset.cleanlinessRating || asset.cleanliness_rating || 0,
    downInYard: asset.downInYard || asset.down_in_yard || false
})

const slimTractor = (asset: TractorAsset) => ({
    ...BASE_ASSET_FIELDS(asset),
    ...VEHICLE_FIELDS(asset),
    freight: asset.freight || ''
})

const slimTrailer = (asset: TrailerAsset) => ({
    ...BASE_ASSET_FIELDS(asset),
    assignedPlant: resolvePlantCode(asset),
    identifyingNumber: asset.trailerNumber || asset.trailer_number || asset.truck_number || asset.asset_number || '',
    lastServiceDate: asset.lastServiceDate,
    trailerType: asset.trailerType || asset.trailer_type || 'Cement'
})

const slimEquipment = (asset: EquipmentAsset) => ({
    ...BASE_ASSET_FIELDS(asset),
    assignedPlant: resolvePlantCode(asset),
    identifyingNumber:
        asset.identifyingNumber || asset.identifying_number || asset.asset_number || asset.truck_number || '',
    lastServiceDate: asset.lastServiceDate
})

const slimPickup = (asset: BaseAsset) => ({
    ...BASE_ASSET_FIELDS(asset),
    assigned: typeof asset.assigned === 'string' ? asset.assigned : '',
    vin: typeof asset.vin === 'string' ? asset.vin : ''
})

const slimOperator = (operator: OperatorRecord) => ({
    employeeId: operator.employeeId,
    id: operator.id,
    plantCode: operator.plantCode,
    position: operator.position,
    status: operator.status
})

/** Drops one plant's cached summary, or every plant's when no code is given. */
const clearAISummaryCache = (plantCode: string | null = null): void => {
    try {
        if (plantCode) {
            const cached = localStorage.getItem(AI_CACHE_KEY)
            if (cached) {
                const cacheData: Record<string, AICacheEntry> = JSON.parse(cached)
                delete cacheData[plantCode]
                localStorage.setItem(AI_CACHE_KEY, JSON.stringify(cacheData))
            }
        } else {
            localStorage.removeItem(AI_CACHE_KEY)
        }
    } catch (error) {
        console.error('Failed to clear AI summary localStorage cache:', error)
    }
}

interface ShopAsset extends BaseAsset {
    downInYard?: boolean
    updatedAt?: string
}

interface ShopHistory {
    asset_id: string
    changed_at: string
    new_value?: string
}

/** Assets In Shop longer than `daysThreshold`, timed from the latest move to In Shop (else the
 *  last update). Assets with no known date are left out. */
const getLongTermShopAssets = (
    assets: ShopAsset[],
    history: ShopHistory[],
    type: string,
    identifierField: string,
    considerFn: (plantCode: string | undefined) => boolean,
    daysThreshold = 6
): ShopAssetResult[] => {
    const thresholdDate = new Date()
    thresholdDate.setDate(thresholdDate.getDate() - daysThreshold)
    return assets
        .filter((a) => a.status === 'In Shop' && considerFn(a.plantCode))
        .map((asset) => {
            const latestShopEntry = history
                .filter((h) => h.asset_id === asset.id && h.new_value === 'In Shop')
                .sort((a, b) => new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime())[0]
            const shopEntryDate = latestShopEntry
                ? new Date(latestShopEntry.changed_at)
                : asset.updatedAt
                  ? new Date(asset.updatedAt)
                  : null
            if (!shopEntryDate || shopEntryDate > thresholdDate) return null
            return {
                daysInShop: Math.floor((Date.now() - shopEntryDate.getTime()) / MS_PER_DAY),
                downInYard: asset.downInYard || false,
                enteredShop: shopEntryDate.toISOString(),
                id: asset.id,
                identifier: (asset[identifierField] as string) || 'Unknown',
                plantCode: asset.plantCode,
                type
            }
        })
        .filter(Boolean) as ShopAssetResult[]
}

const DashboardUtility = {
    AI_CACHE_KEY,
    clearAISummaryCache,
    getLongTermShopAssets,
    slimEquipment,
    slimMixer,
    slimOperator,
    slimPickup,
    slimTractor,
    slimTrailer
}
export default DashboardUtility
