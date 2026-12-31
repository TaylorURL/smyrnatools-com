import { useMemo } from 'react'

/** Plants in the user's region; empty until its plant codes load. */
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
