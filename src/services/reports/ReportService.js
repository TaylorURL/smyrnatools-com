import CacheUtility from '../../utils/caches/CacheUtility'
import { Database } from '../database/DatabaseService'

const TTL_MED = 10 * 60 * 1000
/** PlantService deletes this key after every plant change. */
export const PLANTS_CACHE_KEY = 'plants:all'
/** Drops plants with no code or name and sorts by code as a number (9 before 10). */
function sortPlants(plants) {
    return (plants || [])
        .filter((p) => p.plant_code && p.plant_name)
        .sort((a, b) => {
            const aNum = parseInt(a.plant_code, 10)
            const bNum = parseInt(b.plant_code, 10)
            if (!isNaN(aNum) && !isNaN(bNum)) return aNum - bNum
            return String(a.plant_code).localeCompare(String(b.plant_code))
        })
}
/** Cached plant list for the dashboard, read straight from `plants` as raw snake_case rows (not
 *  `Plant` models). */
class ReportServiceImpl {
    /** Every plant sorted by code, cached for TTL_MED, with its address, map location and shared
     *  site columns. */
    async fetchPlantsSorted() {
        const cached = CacheUtility.get(PLANTS_CACHE_KEY)
        if (cached) return cached
        const { data, error } = await Database.from('plants')
            .select('plant_code,plant_name,plant_address,latitude,longitude,location_group_id,colocated_alias_codes')
            .order('plant_code', { ascending: true })
        // A failed read is not kept, so the next one asks again.
        if (error || !Array.isArray(data)) return []
        return CacheUtility.set(PLANTS_CACHE_KEY, sortPlants(data), TTL_MED)
    }
}
export const ReportService = new ReportServiceImpl()
