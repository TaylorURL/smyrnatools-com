import { useCallback, useRef } from 'react'

/**
 * Resolves the dashboard's plant selector into the set of plant codes in scope,
 * and a predicate that tests a plant code against it.
 *
 * `dashboardPlant` is a single string carrying five different kinds of
 * selection: empty (the whole current region), `MY_PLANTS`, `REGION:<code>`,
 * `DISTRICT:<name>`, or a bare plant code. An empty result set means "no
 * filter", so the predicate admits everything.
 *
 * Home Office is the region that owns no plants of its own, which makes it the
 * exception in most of the branches below: its scope is every plant in the org
 * rather than a region's roster.
 */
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
            // `regionPlants` is empty in Office mode, so a district pick there
            // has to scan every plant in the org instead. This only comes into
            // play on the plant-by-plant fallback below, when the pre-computed
            // region groups are unavailable.
            const plantSource = dashboardPlant?.startsWith('DISTRICT:') && isOffice ? allPlants : regionPlants
            if (dashboardPlant === 'MY_PLANTS' && myPlantCodes?.size > 0) {
                myPlantCodes.forEach((code) => plantSet.add(String(code).trim()))
            } else if (dashboardPlant?.startsWith('REGION:')) {
                const regionCode = dashboardPlant.slice(7)
                const group = (regionGroups || []).find((g) => g.code === regionCode)
                const codes = group?.plantCodes || []
                codes.forEach((code) => plantSet.add(String(code).trim()))
            } else if (dashboardPlant?.startsWith('DISTRICT:')) {
                // District membership only rides along on per-region plant
                // fetches, so `allPlants` cannot answer a district query. In
                // Office mode the pre-computed region groups carry it instead;
                // within a real region the plants already have their districts
                // and the plant-by-plant scan works.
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
                // A named plant is checked before the Office catch-all, so
                // picking one plant while anchored to Home Office narrows the
                // dashboard instead of falling through to every plant.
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
