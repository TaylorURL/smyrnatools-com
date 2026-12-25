import { extractRegionCode, extractRoleNames } from '../../utils/presence/UserPresenceUtility'
import { PlantService } from '../plants/PlantService'
import { UserService } from '../users/UserService'

/** Reads a user's name, roles, weight and region, or a stand-in when the read fails. `isGoingAway`
 *  is asked again before the region, since the page may start closing while this waits. */
export async function fetchUserMeta(userId, isGoingAway) {
    try {
        const [name, rolesData, profile, roleWeight] = await Promise.all([
            UserService.getUserDisplayName(userId),
            UserService.getUserRoles(userId),
            UserService.getUserProfile(userId).catch(() => null),
            UserService.getUserWeight(userId).catch(() => 0)
        ])
        let regionCode = extractRegionCode(profile)
        if (!regionCode && profile?.plant_code && !isGoingAway()) {
            try {
                const regions = await PlantService.fetchRegionsByPlantCode(profile.plant_code)
                if (regions?.length > 0) regionCode = regions[0].regionCode || regions[0].region_code
            } catch (err) {
                console.error(`Failed to resolve region for plant ${profile.plant_code}:`, err)
            }
        }
        return {
            name,
            regionCode,
            roleWeight: roleWeight || 0,
            roles: extractRoleNames(rolesData)
        }
    } catch (err) {
        console.error(`Failed to fetch metadata for user ${userId}:`, err)
        return { name: 'Unknown User', regionCode: null, roleWeight: 0, roles: [] }
    }
}

/** Adds the names of the users' regions to `regionNames`, falling back to the code, and says
 *  whether any was added. */
export async function addRegionNames(regionNames, users, isGoingAway) {
    const codes = [...new Set(users.map((u) => u.regionCode).filter(Boolean))]
    let changed = false
    for (const code of codes) {
        if (isGoingAway()) break
        if (regionNames[code]) continue
        try {
            const region = await PlantService.fetchRegionByCode(code)
            regionNames[code] = region?.regionName || region?.region_name || code
        } catch (err) {
            console.error(`Failed to resolve region name for ${code}:`, err)
            regionNames[code] = code
        }
        changed = true
    }
    return changed
}
