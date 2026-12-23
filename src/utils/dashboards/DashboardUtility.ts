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
    shopStatus?: string | null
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

interface PlantRecord {
    plantCode?: string
    plant_code?: string
}

interface RegionRecord {
    type?: string
}

interface AICacheEntry {
    summary: string
    timestamp: number
}

const AI_CACHE_KEY = 'srm_plant_ai_summaries'
const AI_CACHE_DURATION = 24 * 60 * 60 * 1000
const SERVICE_OVERDUE_DAYS = 180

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
    shopStatus: asset.shopStatus,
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

// Plant summaries are cached in localStorage for a day; bad storage counts as a miss.
const getAISummaryFromCache = (plantCode: string): string | null => {
    try {
        const cached = localStorage.getItem(AI_CACHE_KEY)
        if (!cached) return null
        const cacheData: Record<string, AICacheEntry> = JSON.parse(cached)
        const plantCache = cacheData[plantCode]
        if (!plantCache) return null
        if (Date.now() - plantCache.timestamp > AI_CACHE_DURATION) {
            return null
        }
        return plantCache.summary
    } catch (error) {
        console.error('Failed to read AI summary from localStorage cache:', error)
        return null
    }
}

const setAISummaryToCache = (plantCode: string, summary: string): void => {
    try {
        const cached = localStorage.getItem(AI_CACHE_KEY)
        const cacheData: Record<string, AICacheEntry> = cached ? JSON.parse(cached) : {}
        cacheData[plantCode] = {
            summary,
            timestamp: Date.now()
        }
        localStorage.setItem(AI_CACHE_KEY, JSON.stringify(cacheData))
    } catch (error) {
        console.error('Failed to write AI summary to localStorage cache:', error)
    }
}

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

const extractPlantCode = (plant: PlantRecord): string | undefined => plant.plantCode || plant.plant_code

const addPlantCodesToSet = (plants: PlantRecord[], plantSet: Set<string>): void => {
    for (const plant of plants) {
        const code = extractPlantCode(plant)
        if (code) plantSet.add(String(code).trim())
    }
}

/** The dashboard's plant codes: every plant for Office, else the chosen plant, else the region's. */
const buildPlantSet = (
    region: RegionRecord | null | undefined,
    allPlants: PlantRecord[],
    regionPlants: PlantRecord[],
    dashboardPlant: string | null | undefined
): Set<string> => {
    const plantSet = new Set<string>()
    if (region?.type === 'Office') {
        addPlantCodesToSet(allPlants, plantSet)
    } else if (dashboardPlant) {
        plantSet.add(String(dashboardPlant).trim())
    } else {
        addPlantCodesToSet(regionPlants || [], plantSet)
    }
    return plantSet
}

/** Membership test for a plant set, where an empty set means "not scoped" and
 *  admits everything rather than excluding everything. */
const createConsiderFn = (plantSet: Set<string>): ((plantCode: string | undefined) => boolean) =>
    plantSet.size > 0 ? (plantCode) => plantSet.has(String(plantCode || '').trim()) : () => true

const formatDateForDisplay = (dateValue: string | Date | null | undefined): string => {
    if (!dateValue) return ''
    if (typeof dateValue === 'string' && dateValue.length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(dateValue))
        return dateValue
    try {
        return new Date(dateValue).toISOString().slice(0, 10)
    } catch {
        return String(dateValue)
    }
}

const DashboardUtility = {
    AI_CACHE_DURATION,
    AI_CACHE_KEY,
    SERVICE_OVERDUE_DAYS,
    buildPlantSet,
    clearAISummaryCache,
    createConsiderFn,
    formatDateForDisplay,
    getAISummaryFromCache,
    setAISummaryToCache,
    slimEquipment,
    slimMixer,
    slimOperator,
    slimPickup,
    slimTractor,
    slimTrailer
}
export default DashboardUtility
