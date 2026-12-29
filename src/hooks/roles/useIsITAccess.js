import { useEffect, useState } from 'react'

import { IT_ACCESS_ROLE_NAME } from '../../constants/navigation/NavigationConstants'
import { UserService } from '../../services/users/UserService'

/** True once the signed-in user is known to hold the IT Access role; false until then and on any failure. It
 *  only shapes the page, so whatever it hides must be guarded on the server too. */
export default function useIsITAccess() {
    const [isIT, setIsIT] = useState(false)
    useEffect(() => {
        let cancelled = false
        async function check() {
            try {
                const user = await UserService.getCurrentUser()
                const roles = user?.id ? await UserService.getUserRoles(user.id) : []
                if (!cancelled) setIsIT(roles.some((role) => role?.name === IT_ACCESS_ROLE_NAME))
            } catch {
                if (!cancelled) setIsIT(false)
            }
        }
        check()
        return () => {
            cancelled = true
        }
    }, [])
    return isIT
}
