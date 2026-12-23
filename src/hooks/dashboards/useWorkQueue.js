import { useEffect, useState } from 'react'

import { fetchStatusHistoryMap } from '../../utils/assets/BaseAssetUtility'
import { buildWorkQueue, countRunningByPlant } from '../../utils/dashboards/WorkQueueUtility'

/** Where each fleet keeps its status changes, and the column its ID is in. */
const STATUS_HISTORY = {
    equipment: ['heavy_equipment_history', 'equipment_id'],
    mixers: ['mixers_history', 'mixer_id'],
    pickups: ['pickup_trucks_history', 'truck_id'],
    tractors: ['tractors_history', 'tractor_id'],
    trailers: ['trailers_history', 'trailer_id']
}
const EMPTY_QUEUE = { groups: [], runningByPlant: {}, shopOverSpare: null }

/** The dashboard's work queue for the plants in scope, and each plant's running trucks whatever the
 *  scope. `stats` changes each time the lists or the plants in scope do, which rebuilds the queue. */
export function useWorkQueue({
    createFilterFn,
    dataReady,
    isAggregate,
    pendingStartOperators,
    plantSetRef,
    recordRefs,
    stats,
    trainingOperators
}) {
    const { equipment, mixers, operators, pickups, tractors, trailers } = recordRefs
    // Each fleet's vehicles in the shop at every plant, as one string, so their dates load again only
    // when the vehicles do.
    const [shopIds, setShopIds] = useState('{}')
    const [statusDates, setStatusDates] = useState({})
    const [queue, setQueue] = useState(EMPTY_QUEUE)

    useEffect(() => {
        let cancelled = false
        Promise.all(
            Object.entries(JSON.parse(shopIds)).map(([fleet, ids]) =>
                fetchStatusHistoryMap(...STATUS_HISTORY[fleet], ids)
            )
        ).then((maps) => {
            if (!cancelled) setStatusDates(Object.assign({}, ...maps))
        })
        return () => {
            cancelled = true
        }
    }, [shopIds])

    useEffect(() => {
        if (!dataReady) return
        const consider = createFilterFn(plantSetRef.current)
        const inScope = (ref) => ref.current.filter((a) => a.status !== 'Retired' && consider(a.plantCode))
        const peopleInScope = (people) => people.filter((o) => consider(o.operatorPlant))
        const idsInShop = (ref) => ref.current.filter((a) => a.status === 'In Shop').map((a) => a.id)
        setShopIds(
            JSON.stringify({
                equipment: idsInShop(equipment),
                mixers: idsInShop(mixers),
                pickups: idsInShop(pickups),
                tractors: idsInShop(tractors),
                trailers: idsInShop(trailers)
            })
        )
        const scopedMixers = isAggregate ? [] : inScope(mixers)
        const countOf = (status) => scopedMixers.filter((m) => m.status === status).length
        const shop = countOf('In Shop')
        const spare = countOf('Spare')
        setQueue({
            groups: buildWorkQueue({
                equipment: inScope(equipment),
                mixers: scopedMixers,
                operators: inScope(operators),
                pendingOperators: peopleInScope(pendingStartOperators),
                pickups: inScope(pickups),
                statusDates,
                tractors: inScope(tractors),
                trailers: inScope(trailers),
                trainingOperators: peopleInScope(trainingOperators)
            }),
            runningByPlant: countRunningByPlant((isAggregate ? tractors : mixers).current),
            shopOverSpare: shop > spare ? { shop, spare } : null
        })
    }, [
        createFilterFn,
        dataReady,
        equipment,
        isAggregate,
        mixers,
        operators,
        pendingStartOperators,
        pickups,
        plantSetRef,
        stats,
        statusDates,
        tractors,
        trailers,
        trainingOperators
    ])

    return queue
}
