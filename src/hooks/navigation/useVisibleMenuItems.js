import { useEffect, useState } from 'react'

import {
    AGGREGATE_HIDDEN_ITEMS,
    DEFAULT_HIDDEN_ITEMS,
    IT_ACCESS_ONLY_ITEMS,
    IT_ACCESS_ROLE_NAME,
    MENU_ITEMS,
    OFFICE_ONLY_ITEMS,
    OFFICE_VISIBLE_ITEMS
} from '../../constants/navigation/NavigationConstants'
import { UserService } from '../../services/users/UserService'

/** Filters the global menu by the user's permissions and the region type. */
export function useVisibleMenuItems(userId, regionType, regionCode) {
    const [visibleMenuItems, setVisibleMenuItems] = useState([])
    useEffect(() => {
        async function filterItems() {
            if (!userId) return setVisibleMenuItems([])
            try {
                const [permissions, userRoles] = await Promise.all([
                    UserService.getUserPermissions(userId),
                    UserService.getUserRoles(userId)
                ])
                const hasITAccess = userRoles.some((role) => role.name === IT_ACCESS_ROLE_NAME)
                let filtered = MENU_ITEMS.filter(
                    (item) =>
                        permissions.includes(item.permission) &&
                        (hasITAccess || !IT_ACCESS_ONLY_ITEMS.includes(item.id))
                )
                if (regionType === 'Office') {
                    filtered = filtered.filter(
                        (item) => OFFICE_VISIBLE_ITEMS.includes(item.id) || OFFICE_ONLY_ITEMS.includes(item.id)
                    )
                } else if (regionType === 'Aggregate') {
                    filtered = filtered.filter(
                        (item) => !AGGREGATE_HIDDEN_ITEMS.includes(item.id) && !OFFICE_ONLY_ITEMS.includes(item.id)
                    )
                } else {
                    filtered = filtered.filter(
                        (item) => !DEFAULT_HIDDEN_ITEMS.includes(item.id) && !OFFICE_ONLY_ITEMS.includes(item.id)
                    )
                }
                setVisibleMenuItems(filtered)
            } catch {
                setVisibleMenuItems([])
            }
        }
        filterItems()
    }, [userId, regionType, regionCode])
    return visibleMenuItems
}
