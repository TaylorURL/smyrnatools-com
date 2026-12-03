import { useEffect, useState } from 'react'

import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { UserAccentService } from '../../services/themes/UserAccentService'

/** A user's accent colour, or the default while loading or if unset. `UserAccentService` batches
 *  lookups made at the same moment. */
export function useUserAccent(userId) {
    const initial = userId ? UserAccentService.get(userId) : DEFAULT_ACCENT_COLOR
    const [accentColor, setAccentColor] = useState(initial)
    useEffect(() => {
        if (!userId) {
            setAccentColor(DEFAULT_ACCENT_COLOR)
            return
        }
        let active = true
        setAccentColor(UserAccentService.get(userId))
        UserAccentService.ensure(userId).then((color) => {
            if (active) setAccentColor(color)
        })
        const unsubscribe = UserAccentService.subscribe(() => {
            if (active) setAccentColor(UserAccentService.get(userId))
        })
        return () => {
            active = false
            unsubscribe()
        }
    }, [userId])
    return accentColor
}
