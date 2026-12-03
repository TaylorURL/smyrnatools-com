import { useEffect, useState } from 'react'

import { PlantService } from '../../services/plants/PlantService'

/**
 * Tracks the region code derived from the trailer's currently assigned plant.
 * Returns null when the lookup fails or no plant is assigned.
 */
export function useCurrentRegionForTrailer(assignedPlant) {
    const [currentRegion, setCurrentRegion] = useState(null)

    useEffect(() => {
        if (!assignedPlant) return
        PlantService.fetchRegionsByPlantCode(assignedPlant)
            .then((regions) => {
                if (regions && regions.length > 0) {
                    setCurrentRegion(regions[0].regionCode)
                } else {
                    setCurrentRegion(null)
                }
            })
            .catch(() => setCurrentRegion(null))
    }, [assignedPlant])

    return currentRegion
}
