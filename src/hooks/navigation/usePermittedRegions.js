import { useEffect, useState } from 'react'

import { UserService } from '../../services/users/UserService'

/** Loads the regions a user is permitted to access and auto-selects the first
 *  one if no region is currently selected. */
export function usePermittedRegions(userId, regionCode, updatePreferences) {
    const [permittedRegions, setPermittedRegions] = useState([])
    useEffect(() => {
        async function fetchRegions() {
            if (!userId) return setPermittedRegions([])
            try {
                const regions = await UserService.getPermittedRegions(userId).catch(() => [])
                setPermittedRegions(regions)
                if (!regionCode && regions.length) {
                    const first = regions[0]
                    updatePreferences('selectedRegion', {
                        code: first.regionCode || first.region_code,
                        name: first.regionName || first.region_name || '',
                        type: first.type || first.region_type || ''
                    })
                }
            } catch {
                setPermittedRegions([])
            }
        }
        fetchRegions()
    }, [userId, regionCode, updatePreferences])
    return permittedRegions
}
