import { useCallback, useEffect, useState } from 'react'

import { createRealtimeChannel, Database, subscribeRealtimeChannel } from '../../services/database/DatabaseService'
import { PlantService } from '../../services/plants/PlantService'

/** The trucks in each plant's yard, the feed's health and the plants the user may see, kept live
 *  over realtime, plus a clock that ticks every second for the countdowns. */
export default function useDispatchYard(regionCode) {
    const [trucks, setTrucks] = useState([])
    const [feed, setFeed] = useState(null)
    const [plants, setPlants] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [now, setNow] = useState(() => Date.now())

    const load = useCallback(async () => {
        const [trucksResult, feedResult] = await Promise.all([
            Database.from('dispatch_yard_trucks').select('*').eq('in_yard', true),
            Database.from('dispatch_feed').select('*').eq('id', 1).maybeSingle()
        ])
        if (!trucksResult.error) setTrucks(trucksResult.data || [])
        if (!feedResult.error) setFeed(feedResult.data || null)
    }, [])

    useEffect(() => {
        let cancelled = false
        async function loadPlants() {
            try {
                const [{ data }, allowed] = await Promise.all([
                    Database.from('plants').select('plant_code, plant_name'),
                    PlantService.getAllowedPlantCodes(regionCode).catch(() => null)
                ])
                if (cancelled) return
                const visible = (data || []).filter(
                    (p) => !allowed || allowed.has(String(p.plant_code).trim().toUpperCase())
                )
                setPlants(visible)
            } catch {
                if (!cancelled) setPlants([])
            }
        }
        Promise.all([loadPlants(), load()]).finally(() => {
            if (!cancelled) setIsLoading(false)
        })
        return () => {
            cancelled = true
        }
    }, [load, regionCode])

    useEffect(() => {
        const channel = createRealtimeChannel('dispatch-yard')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'dispatch_yard_trucks' }, (payload) => {
                const row = payload.new
                const id = row?.samsara_id ?? payload.old?.samsara_id
                setTrucks((prev) => {
                    const rest = prev.filter((t) => t.samsara_id !== id)
                    return row && row.in_yard ? [...rest, row] : rest
                })
            })
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'dispatch_feed' }, (payload) => {
                setFeed(payload.new)
            })
        subscribeRealtimeChannel(channel, null, load)
        return () => {
            Database.removeChannel(channel)
        }
    }, [load])

    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 1000)
        return () => clearInterval(id)
    }, [])

    return { feed, isLoading, now, plants, trucks }
}
