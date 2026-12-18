import { useCallback, useEffect, useState } from 'react'

import { createRealtimeChannel, Database, subscribeRealtimeChannel } from '../../services/database/DatabaseService'
import { PlantService } from '../../services/plants/PlantService'
import { isDispatchOpen } from '../../utils/dispatch/DispatchTimerUtility'

/** Every tracked mixer's yard and engine state, the feed's health, each mixer's operator and plant
 *  from Smyrna Tools, and the plants the user may see, kept live over realtime, plus a clock that
 *  ticks every second for the yard timers. */
export default function useDispatchYard(regionCode) {
    const [trucks, setTrucks] = useState([])
    const [feed, setFeed] = useState(null)
    const [plants, setPlants] = useState([])
    const [allowedPlantCodes, setAllowedPlantCodes] = useState(null)
    const [mixerInfo, setMixerInfo] = useState(() => new Map())
    const [isLoading, setIsLoading] = useState(true)
    const [now, setNow] = useState(() => Date.now())

    const load = useCallback(async () => {
        const [trucksResult, feedResult] = await Promise.all([
            Database.from('dispatch_yard_trucks').select('*'),
            Database.from('dispatch_feed').select('*').eq('id', 1).maybeSingle()
        ])
        if (!trucksResult.error) setTrucks(trucksResult.data || [])
        if (!feedResult.error) setFeed(feedResult.data || null)
    }, [])

    useEffect(() => {
        let cancelled = false
        async function loadReference() {
            try {
                const [plantsResult, mixersResult, operatorsResult, allowed] = await Promise.all([
                    Database.from('plants').select('plant_code, plant_name'),
                    Database.from('mixers').select('id, assigned_plant, assigned_operator'),
                    Database.from('operators').select('employee_id, name'),
                    PlantService.getAllowedPlantCodes(regionCode).catch(() => null)
                ])
                if (cancelled) return
                const operatorNames = new Map((operatorsResult.data || []).map((o) => [o.employee_id, o.name]))
                setMixerInfo(
                    new Map(
                        (mixersResult.data || []).map((m) => [
                            m.id,
                            {
                                assignedPlant: m.assigned_plant,
                                operatorName: operatorNames.get(m.assigned_operator) || null
                            }
                        ])
                    )
                )
                setAllowedPlantCodes(allowed)
                setPlants(
                    (plantsResult.data || []).filter(
                        (p) => !allowed || allowed.has(String(p.plant_code).trim().toUpperCase())
                    )
                )
            } catch {
                if (!cancelled) setPlants([])
            }
        }
        Promise.all([loadReference(), load()]).finally(() => {
            if (!cancelled) setIsLoading(false)
        })
        return () => {
            cancelled = true
        }
    }, [load, regionCode])

    const isOpen = isDispatchOpen(new Date(now))

    // Live only in dispatch hours: outside them nothing is listened to and the clock ticks once a
    // minute, just to notice the next opening.
    useEffect(() => {
        if (!isOpen) return undefined
        load()
        const channel = createRealtimeChannel('dispatch-yard')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'dispatch_yard_trucks' }, (payload) => {
                const row = payload.new
                const id = row?.samsara_id ?? payload.old?.samsara_id
                setTrucks((prev) => {
                    const rest = prev.filter((t) => t.samsara_id !== id)
                    return row?.samsara_id ? [...rest, row] : rest
                })
            })
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'dispatch_feed' }, (payload) => {
                setFeed(payload.new)
            })
        subscribeRealtimeChannel(channel, null, load)
        return () => {
            Database.removeChannel(channel)
        }
    }, [isOpen, load])

    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), isOpen ? 1000 : 60000)
        return () => clearInterval(id)
    }, [isOpen])

    return { allowedPlantCodes, feed, isLoading, isOpen, mixerInfo, now, plants, trucks }
}
