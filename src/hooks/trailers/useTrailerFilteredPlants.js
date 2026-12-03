import { useMemo } from 'react'

/**
 * Filters the global plant list down to the user's active region.
 */
export function useTrailerFilteredPlants(plants, regionPlantCodes) {
    return useMemo(() => {
        if (!regionPlantCodes || regionPlantCodes.size === 0) return []
        return plants.filter((p) =>
            regionPlantCodes.has(
                String(p.plantCode || p.plant_code || '')
                    .trim()
                    .toUpperCase()
            )
        )
    }, [plants, regionPlantCodes])
}
