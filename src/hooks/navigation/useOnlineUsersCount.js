import { useEffect, useState } from 'react'

import { UserPresenceService } from '../../services/presence/UserPresenceService'

/** Tracks the online-user count from UserPresenceService and keeps it in sync. */
export function useOnlineUsersCount() {
    const [onlineUsersCount, setOnlineUsersCount] = useState(0)
    useEffect(() => {
        const setupAndInit = async () => {
            try {
                await UserPresenceService.setup()
                await UserPresenceService.initOnlineUsers()
                setOnlineUsersCount(UserPresenceService.getOnlineUsers().length)
            } catch {
                setOnlineUsersCount(0)
            }
        }
        setupAndInit()
        const handleUpdate = (snapshot) => {
            setOnlineUsersCount(snapshot.users?.length || 0)
        }
        UserPresenceService.addOnlineUsersListener(handleUpdate)
        return () => UserPresenceService.removeOnlineUsersListener(handleUpdate)
    }, [])
    return onlineUsersCount
}
