import { useMemo } from 'react'

/**
 * Filters the global plant list by the user's active region. "Office" regions
 * see every plant; otherwise restricted to the region's plant codes. Always
 * sorted numerically by plant code.
 */
export function useManagerFilteredPlants(plants, regionPlantCodes, regionType) {
    return useMemo(() => {
        const sortByCode = (a, b) =>
            parseInt(a.plant_code?.replace(/\D/g, '') || '0') - parseInt(b.plant_code?.replace(/\D/g, '') || '0')
        const allPlants = plants.slice().sort(sortByCode)
        if (regionType === 'Office') return allPlants
        if (!regionPlantCodes || regionPlantCodes.size === 0) return allPlants
        return plants
            .filter((p) =>
                regionPlantCodes.has(
                    String(p.plant_code || '')
                        .trim()
                        .toUpperCase()
                )
            )
            .sort(sortByCode)
    }, [plants, regionPlantCodes, regionType])
}
