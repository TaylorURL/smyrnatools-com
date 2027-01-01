import { Plant } from '../../models/plants/Plant'
import Region from '../../models/regions/Region'
import CacheUtility from '../../utils/caches/CacheUtility'
import APIService from '../network/APIService'
import { PLANTS_CACHE_KEY } from '../reports/ReportService'
import { UserService } from '../users/UserService'

const SERVICE_PREFIX = 'plant-service'
/** Plants and regions (Concrete, Aggregate or Office). `getAllowedPlantCodes` gives the plant codes
 *  lists filter by. `allRegions` is the last-fetched rows, used only by `getRegionByCode`. */
class PlantServiceImpl {
    allRegions = []

    async fetchAllPlants() {
        const { res, json } = await APIService.post(`/${SERVICE_PREFIX}/fetch-all`)
        if (!res.ok) throw new Error(json?.error || 'Failed to fetch plants')
        return (json?.data ?? []).map((row) => Plant.fromRow(row))
    }
    /** All plants, limited to `regionCodes` (a set of plant codes from `getAllowedPlantCodes`).
     *  A null or empty set means all. */
    async fetchPlants(regionCodes = null) {
        const all = await this.fetchAllPlants()
        if (regionCodes && regionCodes.size > 0) {
            return all.filter((p) =>
                regionCodes.has(
                    String(p.plantCode || '')
                        .trim()
                        .toUpperCase()
                )
            )
        }
        return all
    }
    async createPlant(plantCode, plantName) {
        if (!plantCode?.trim() || !plantName?.trim()) throw new Error('Plant code and name are required')
        const { res, json } = await APIService.post(`/${SERVICE_PREFIX}/create`, { plantCode, plantName })
        if (!res.ok || json?.success !== true) throw new Error(json?.error || 'Failed to create plant')
        CacheUtility.delete(PLANTS_CACHE_KEY)
        return true
    }
    /** Updates a plant's name and any of address, latitude and longitude. Fields left out are
     *  kept, not cleared. */
    async updatePlant(plantCode, plantName, { plantAddress, latitude, longitude } = {}) {
        if (!plantCode?.trim() || !plantName?.trim()) throw new Error('Plant code and name are required')
        const payload = { plantCode, plantName }
        if (plantAddress !== undefined) payload.plantAddress = plantAddress
        if (latitude !== undefined) payload.latitude = latitude
        if (longitude !== undefined) payload.longitude = longitude
        const { res, json } = await APIService.post(`/${SERVICE_PREFIX}/update`, payload)
        if (!res.ok || json?.success !== true) throw new Error(json?.error || 'Failed to update plant')
        CacheUtility.delete(PLANTS_CACHE_KEY)
        return true
    }
    /** Replaces the group of plants sharing this plant's site with `[plantCode,
     *  ...siblingPlantCodes]`. An empty list makes it stand alone. */
    async updatePlantColocation(plantCode, siblingPlantCodes) {
        if (!plantCode?.trim()) throw new Error('Plant code is required')
        const siblings = Array.isArray(siblingPlantCodes) ? siblingPlantCodes : []
        const { res, json } = await APIService.post(`/${SERVICE_PREFIX}/update-colocation`, {
            plantCode,
            siblingPlantCodes: siblings
        })
        if (!res.ok || json?.success !== true) throw new Error(json?.error || 'Failed to update plant co-location')
        CacheUtility.delete(PLANTS_CACHE_KEY)
        return true
    }
    /** Replaces the plant's managers with the full list given, and returns the list the server
     *  saved. */
    async updatePlantManagers(plantCode, managerUserIds) {
        if (!plantCode?.trim()) throw new Error('Plant code is required')
        const payload = Array.isArray(managerUserIds) ? managerUserIds : []
        const { res, json } = await APIService.post(`/${SERVICE_PREFIX}/update-managers`, {
            managerUserIds: payload,
            plantCode
        })
        if (!res.ok || json?.success !== true) throw new Error(json?.error || 'Failed to update plant managers')
        CacheUtility.delete(PLANTS_CACHE_KEY)
        return Array.isArray(json?.managerUserIds) ? json.managerUserIds : payload
    }
    async deletePlant(plantCode) {
        if (!plantCode) throw new Error('Plant code is required')
        const { res, json } = await APIService.post(`/${SERVICE_PREFIX}/delete`, { plantCode })
        if (!res.ok || json?.success !== true) throw new Error(json?.error || 'Failed to delete plant')
        CacheUtility.delete(PLANTS_CACHE_KEY)
        return true
    }
    async fetchRegions() {
        const { res, json } = await APIService.post('/region-service/fetch-regions')
        if (!res.ok) throw new Error(json?.error || 'Failed to fetch regions')
        const data = json?.data ?? []
        this.allRegions = data
        return data.map((row) => Region.fromRow(row))
    }
    /** Fetches a region by code, answering from the cached rows when they hold it. */
    async fetchRegionByCode(regionCode) {
        if (!regionCode) throw new Error('Region code is required')
        const region = this.getRegionByCode(regionCode)
        if (region) return region
        const { res, json } = await APIService.post('/region-service/fetch-region-by-code', { regionCode })
        if (!res.ok) throw new Error(json?.error || 'Failed to fetch region')
        const data = json?.data ?? null
        return data ? Region.fromRow(data) : null
    }
    /** Looks up a region in the cached rows. Null until `fetchRegions` has run. */
    getRegionByCode(regionCode) {
        const region = this.allRegions.find((r) => r.region_code === regionCode)
        return region ? Region.fromRow(region) : null
    }
    /** Reloads the cached rows after a change. The change is saved by then, so a failed reload is only logged. */
    async _refreshRegions() {
        try {
            await this.fetchRegions()
        } catch (err) {
            console.error('Failed to reload regions:', err)
        }
    }
    async createRegion(regionCode, regionName, type) {
        if (!regionCode?.trim() || !regionName?.trim()) throw new Error('Region code and name are required')
        if (!type || !['Concrete', 'Aggregate', 'Office'].includes(type)) throw new Error('Region type is invalid')
        const { res, json } = await APIService.post('/region-service/create', { regionCode, regionName, type })
        if (!res.ok || json?.success !== true) throw new Error(json?.error || 'Failed to create region')
        await this._refreshRegions()
        return true
    }
    /** Updates a region's name, plants (a plant left out is removed) and districts. A missing or
     *  invalid `type` is not changed. */
    async updateRegion(regionCode, regionName, plantCodes = [], type, plantDistricts = {}) {
        if (!regionCode?.trim() || !regionName?.trim()) throw new Error('Region code and name are required')
        const payload = { plantCodes, plantDistricts, regionCode, regionName }
        if (type && ['Concrete', 'Aggregate', 'Office'].includes(type)) payload.type = type
        const { res, json } = await APIService.post('/region-service/update', payload)
        if (!res.ok || json?.success !== true) throw new Error(json?.error || 'Failed to update region')
        await this._refreshRegions()
        return true
    }
    async deleteRegion(regionCode) {
        if (!regionCode) throw new Error('Region code is required')
        const { res, json } = await APIService.post('/region-service/delete', { regionCode })
        if (!res.ok || json?.success !== true) throw new Error(json?.error || 'Failed to delete region')
        await this._refreshRegions()
        return true
    }
    /** One region's plants with districts. Tries three times, then throws. */
    async loadRegionPlants(regionCode) {
        if (!regionCode) throw new Error('Region code is required')
        let attempt = 0
        const maxAttempts = 3
        while (attempt < maxAttempts) {
            try {
                const { res, json } = await APIService.post('/region-service/fetch-region-plants', { regionCode })
                if (res && res.ok) {
                    const data = json?.data ?? []
                    return data.map((row) => ({
                        districts: Array.isArray(row.districts) ? row.districts : [],
                        plantCode: row.plant_code,
                        plantName: row.plant_name
                    }))
                }
            } catch (err) {
                console.error(`Failed to fetch region plants (attempt ${attempt + 1}/${maxAttempts}):`, err)
            }
            attempt += 1
            const delay = Math.min(4000, 500 * 2 ** (attempt - 1))
            await new Promise((r) => setTimeout(r, delay))
        }
        throw new Error('Failed to fetch region plants')
    }
    /** `loadRegionPlants`, but a failure gives an empty list, which `getAllowedPlantCodes` turns into "no plants
     *  allowed". A caller that saves the list must use `loadRegionPlants`. */
    async fetchRegionPlants(regionCode) {
        if (!regionCode) throw new Error('Region code is required')
        return this.loadRegionPlants(regionCode).catch(() => [])
    }
    async fetchRegionsByPlantCode(plantCode) {
        if (!plantCode) throw new Error('Plant code is required')
        const { res, json } = await APIService.post('/region-service/fetch-regions-by-plant-code', { plantCode })
        if (!res.ok) throw new Error(json?.error || 'Failed to fetch regions by plant code')
        const data = json?.data ?? []
        return data.map((row) => Region.fromRow(row))
    }
    /** The uppercase plant codes the user may see, from the selected region or their plant's
     *  region. Null means no limit; an empty set means none. */
    async getAllowedPlantCodes(selectedRegionCode) {
        const regionCode = selectedRegionCode || (await this._resolveRegionCodeFromProfile())
        if (!regionCode) return null
        const regionPlants = await this.fetchRegionPlants(regionCode)
        return new Set(
            regionPlants
                .map((p) =>
                    String(p.plantCode || p.plant_code || '')
                        .trim()
                        .toUpperCase()
                )
                .filter(Boolean)
        )
    }
    /** The first region of the user's plant, or '' if anything is missing. */
    async _resolveRegionCodeFromProfile() {
        const user = await UserService.getCurrentUser()
        if (!user?.id) return ''
        const profilePlant = await UserService.getUserPlant(user.id)
        const plantCode =
            typeof profilePlant === 'string' ? profilePlant : profilePlant?.plant_code || profilePlant?.plantCode || ''
        if (!plantCode) return ''
        const regions = await this.fetchRegionsByPlantCode(plantCode)
        const firstRegion = Array.isArray(regions) && regions.length ? regions[0] : null
        return firstRegion?.regionCode || firstRegion?.region_code || ''
    }
}
export const PlantService = new PlantServiceImpl()
