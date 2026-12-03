import { useCallback, useState } from 'react'

import { UserService } from '../../services/users/UserService'

/**
 * Loads the current user's highest role weight; falls back to 0 when the
 * lookup fails or while signed out.
 */
export function useCurrentUserRoleWeight(userId) {
    const [currentUserRoleWeight, setCurrentUserRoleWeight] = useState(0)
    const fetchCurrentUserRole = useCallback(
        async function fetchCurrentUserRole() {
            try {
                if (!userId) return
                const highestRole = await UserService.getHighestRole(userId)
                setCurrentUserRoleWeight(highestRole?.weight || 0)
            } catch {
                setCurrentUserRoleWeight(0)
            }
        },
        [userId]
    )
    return { currentUserRoleWeight, fetchCurrentUserRole }
}
