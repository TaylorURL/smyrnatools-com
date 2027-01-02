import { useCallback, useEffect, useMemo, useState } from 'react'

import { getSessionUserId } from '../../services/auth/SessionService'
import { UserService } from '../../services/users/UserService'
import { isPlantManagerRole } from '../../utils/notes/StaleNoteUtility'

const SAVED_KEY = 'dispatch.drone'
/** `moves` is how the camera goes when it is started again after being stopped. `open` is what the view shows first: `auto`, `mine`, `rotation`, `all` or a plant's code. */
const DEFAULTS = { camera: 'sweep', moves: 'sweep', open: 'auto', seconds: 20, skip: [], words: true }
/** Plants that share a yard with another, which has the row for both. */
const SHARED_YARD = { 404: '403', 409: '408' }

function readSaved() {
    try {
        return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SAVED_KEY)) }
    } catch {
        return DEFAULTS
    }
}

/** The signed-in person's own plant and whether they manage it, once both are known. */
function useOwnPlant(enabled) {
    const [own, setOwn] = useState(null)
    const uid = getSessionUserId()
    useEffect(() => {
        if (!enabled || !uid) return undefined
        let cancelled = false
        Promise.all([
            UserService.getUserRoles(uid).catch(() => []),
            UserService.getUserPlant(uid).catch(() => null)
        ]).then(([roles, plant]) => {
            if (cancelled) return
            const code = String((typeof plant === 'string' ? plant : plant?.plant_code) || '').trim()
            setOwn({ code: SHARED_YARD[code] || code, manages: roles.some((role) => isPlantManagerRole(role?.name)) })
        })
        return () => {
            cancelled = true
        }
    }, [enabled, uid])
    return own
}

/** Which plant the Drone View is over. Plant managers start at their own plant and stay there; everyone else starts on
 *  a rotation through every plant. A null `code` is all of them at once. `codes` are the plants on the board. */
export default function useDroneRotation(codes, enabled = true) {
    const [saved, setSaved] = useState(readSaved)
    const own = useOwnPlant(enabled)
    const key = codes.join(',')
    const [spot, setSpot] = useState(null)
    const [held, hold] = useState(false)

    const change = useCallback((changes) => {
        setSaved((held) => {
            const next = { ...held, ...changes }
            localStorage.setItem(SAVED_KEY, JSON.stringify(next))
            return next
        })
    }, [])

    const moving = saved.camera !== 'still'
    const move = useCallback(
        () => change(moving ? { camera: 'still', moves: saved.camera } : { camera: saved.moves }),
        [change, moving, saved.camera, saved.moves]
    )

    const home = own && codes.includes(own.code) ? own.code : null
    const route = useMemo(() => {
        const kept = key.split(',').filter((code) => code && !saved.skip.includes(code))
        return kept.length ? kept : key.split(',')
    }, [key, saved.skip])

    useEffect(() => {
        if (!key || !own) return
        const { open } = saved
        const listed = key.split(',')
        if (open === 'all') setSpot({ code: null, playing: false })
        else if (listed.includes(open)) setSpot({ code: open, playing: false })
        else if (home && (open === 'mine' || (open === 'auto' && own.manages))) setSpot({ code: home, playing: false })
        else setSpot({ code: route[0], playing: true })
        // Only what it opens on moves it; a plant skipped later is passed over when its turn comes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, own, saved.open])

    const code = spot?.code ?? null
    const playing = !!spot?.playing && route.length > 1
    const beside = useCallback(
        (step) => route[(route.indexOf(code) + step + route.length) % route.length],
        [code, route]
    )
    const go = useCallback((to) => setSpot({ code: to, playing: false }), [])
    const turn = useCallback((step) => setSpot((held) => ({ ...held, code: beside(step) })), [beside])
    const play = useCallback(
        () => setSpot((held) => ({ code: held.code ?? route[0], playing: !held.playing })),
        [route]
    )

    useEffect(() => {
        // The next plant waits while someone has hold of this one, and then for its full time
        if (!enabled || !playing || held) return undefined
        const id = setInterval(() => {
            if (!document.hidden) turn(1)
        }, saved.seconds * 1000)
        return () => clearInterval(id)
    }, [enabled, held, playing, saved.seconds, turn])

    return {
        change,
        code,
        go,
        held,
        hold,
        home,
        move,
        moving,
        next: playing ? beside(1) : null,
        play,
        playing,
        ready: !!spot,
        saved,
        turn
    }
}
