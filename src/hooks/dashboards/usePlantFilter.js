import { useCallback, useRef } from 'react'

/** Turns `dashboardPlant` (empty, `MY_PLANTS`, `REGION:`, `DISTRICT:` or a plant code) into a set of
 *  plant codes and a test for them. Empty means all; Home Office covers every plant. */
export function usePlantFilter(
    dashboardRegionCode,
    dashboardPlant,
    regionPlants,
    allPlants,
    myPlantCodes,
    regionGroups
) {
    const plantSetRef = useRef(new Set())
    const updatePlantSet = useCallback(
        (regionType) => {
            const isOffice = regionType === 'Office'
            const plantSet = new Set()
            // Office has no `regionPlants`, so a district there searches all plants (only used when
            // region groups aren't loaded).
            const plantSource = dashboardPlant?.startsWith('DISTRICT:') && isOffice ? allPlants : regionPlants
            if (dashboardPlant === 'MY_PLANTS' && myPlantCodes?.size > 0) {
                myPlantCodes.forEach((code) => plantSet.add(String(code).trim()))
            } else if (dashboardPlant?.startsWith('REGION:')) {
                const regionCode = dashboardPlant.slice(7)
                const group = (regionGroups || []).find((g) => g.code === regionCode)
                const codes = group?.plantCodes || []
                codes.forEach((code) => plantSet.add(String(code).trim()))
            } else if (dashboardPlant?.startsWith('DISTRICT:')) {
                // `allPlants` has no districts, so Office uses the region groups; a normal region's
                // plants already have them.
                const districtName = dashboardPlant.slice(9)
                if (isOffice && regionGroups?.length) {
                    regionGroups.forEach((region) => {
                        ;(region.districts || []).forEach((district) => {
                            if (district.name === districtName) {
                                district.plantCodes.forEach((code) => plantSet.add(String(code).trim()))
                            }
                        })
                    })
                } else {
                    const plants = plantSource || []
                    plants.forEach((p) => {
                        const code = p.plantCode || p.plant_code
                        const dists = p.districts || []
                        if (dists.some((d) => (typeof d === 'string' ? d : d?.name) === districtName)) {
                            plantSet.add(String(code).trim())
                        }
                    })
                }
            } else if (dashboardPlant) {
                // Checked before the Office case, so picking one plant in Home Office narrows to it.
                plantSet.add(String(dashboardPlant).trim())
            } else if (isOffice) {
                allPlants.forEach((p) => {
                    const code = p.plantCode || p.plant_code
                    if (code) plantSet.add(String(code).trim())
                })
            } else {
                const plants = regionPlants || []
                plants.forEach((p) => {
                    const code = p.plantCode || p.plant_code
                    if (code) plantSet.add(String(code).trim())
                })
            }
            plantSetRef.current = plantSet
            return plantSet
        },
        [dashboardPlant, regionPlants, allPlants, myPlantCodes, regionGroups]
    )
    const createFilterFn = useCallback((plantSet) => {
        const filterActive = plantSet.size > 0
        return (plantCode) => !filterActive || plantSet.has(String(plantCode || '').trim())
    }, [])
    return { createFilterFn, plantSetRef, updatePlantSet }
}
