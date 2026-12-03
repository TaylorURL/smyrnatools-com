import { useEffect, useState } from 'react'

import { PlantService } from '../../services/plants/PlantService'
import { UserService } from '../../services/users/UserService'

/**
 * Resolves the active region code: prefers the user's selected region, then
 * falls back to the region(s) associated with the user's assigned plant.
 */
async function resolveActiveRegionCode(preferenceRegionCode) {
    let regionCode = preferenceRegionCode || ''
    if (regionCode) return regionCode
    const user = await UserService.getCurrentUser()
    const uid = user?.id || ''
    if (!uid) return ''
    const profilePlant = await UserService.getUserPlant(uid)
    const plantCode =
        typeof profilePlant === 'string' ? profilePlant : profilePlant?.plant_code || profilePlant?.plantCode || ''
    if (!plantCode) return ''
    const regions = await PlantService.fetchRegionsByPlantCode(plantCode)
    const r = Array.isArray(regions) && regions.length ? regions[0] : null
    return r ? r.regionCode || r.region_code || '' : ''
}

/**
 * Loads and tracks the set of plant codes scoped to the user's active region.
 * Returns a Set of normalized (uppercase, trimmed) codes.
 */
export function useTrailerRegionPlantCodes(selectedRegionCode) {
    const [regionPlantCodes, setRegionPlantCodes] = useState(new Set())

    useEffect(() => {
        let cancelled = false
        async function loadAllowedPlants() {
            try {
                const regionCode = await resolveActiveRegionCode(selectedRegionCode)
                if (!regionCode) {
                    if (!cancelled) setRegionPlantCodes(new Set())
                    return
                }
                const regionPlants = await PlantService.fetchRegionPlants(regionCode)
                if (cancelled) return
                const codes = new Set(
                    regionPlants
                        .map((p) =>
                            String(p.plantCode || p.plant_code || '')
                                .trim()
                                .toUpperCase()
                        )
                        .filter(Boolean)
                )
                setRegionPlantCodes(codes)
            } catch {
                if (!cancelled) setRegionPlantCodes(new Set())
            }
        }
        loadAllowedPlants()
        return () => {
            cancelled = true
        }
    }, [selectedRegionCode])

    return regionPlantCodes
}
