import { useEffect, useState } from 'react'

import { UserAccentService } from '../../services/themes/UserAccentService'

/** Accent colours for many users in one batch, as `{ userId: '#hex' }`. */
export function useUserAccents(userIds) {
    const ids = Array.isArray(userIds) ? userIds : []
    const initial = {}
    for (const id of ids) initial[id] = UserAccentService.get(id)
    const [accents, setAccents] = useState(initial)
    const key = ids.filter(Boolean).join(',')
    useEffect(() => {
        if (ids.length === 0) {
            setAccents({})
            return
        }
        let active = true
        UserAccentService.ensureMany(ids).then((map) => {
            if (active) setAccents(map)
        })
        const unsubscribe = UserAccentService.subscribe(() => {
            if (!active) return
            const next = {}
            for (const id of ids) next[id] = UserAccentService.get(id)
            setAccents(next)
        })
        return () => {
            active = false
            unsubscribe()
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key])
    return accents
}
