import { useEffect, useState } from 'react'

import { UserService } from '../../services/users/UserService'

/**
 * Resolves whether the current user has the `detailview.delete` permission.
 */
export function useCanDeleteTrailer() {
    const [canDeleteTrailer, setCanDeleteTrailer] = useState(false)

    useEffect(() => {
        async function checkDeletePermission() {
            try {
                const currentUser = await UserService.getCurrentUser()
                const userId = currentUser?.id || currentUser
                if (!userId) {
                    setCanDeleteTrailer(false)
                    return
                }
                const hasPermission = await UserService.hasPermission(userId, 'detailview.delete')
                setCanDeleteTrailer(hasPermission)
            } catch {
                setCanDeleteTrailer(false)
            }
        }
        checkDeletePermission()
    }, [])

    return canDeleteTrailer
}
