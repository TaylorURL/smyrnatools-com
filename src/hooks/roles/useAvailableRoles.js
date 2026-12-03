import { useState } from 'react'

import { UserService } from '../../services/users/UserService'

/**
 * Loads the full list of roles for the role select dropdown.
 */
export function useAvailableRoles() {
    const [availableRoles, setAvailableRoles] = useState([])
    async function fetchRoles() {
        try {
            const rolesData = await UserService.getAllRoles()
            setAvailableRoles(rolesData)
        } catch {
            setAvailableRoles([])
        }
    }
    return { availableRoles, fetchRoles }
}
