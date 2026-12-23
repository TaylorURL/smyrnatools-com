import { useEffect, useState } from 'react'

import { fetchStatusHistoryMap } from '../../utils/assets/BaseAssetUtility'
import { buildWorkQueue, countRunningByPlant } from '../../utils/dashboards/WorkQueueUtility'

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
    const { equipment, mixers, operators, tractors, trailers } = recordRefs
    // The trucks in the shop at every plant, as one string per list, so their dates load again only
    // when the trucks do.
    const [shopMixerIds, setShopMixerIds] = useState('')
    const [shopTractorIds, setShopTractorIds] = useState('')
    const [statusDates, setStatusDates] = useState({})
    const [queue, setQueue] = useState(EMPTY_QUEUE)

    useEffect(() => {
        let cancelled = false
        const toList = (ids) => ids.split(',').filter(Boolean)
        Promise.all([
            fetchStatusHistoryMap('mixers_history', 'mixer_id', toList(shopMixerIds)),
            fetchStatusHistoryMap('tractors_history', 'tractor_id', toList(shopTractorIds))
        ]).then((maps) => {
            if (!cancelled) setStatusDates(Object.assign({}, ...maps))
        })
        return () => {
            cancelled = true
        }
    }, [shopMixerIds, shopTractorIds])

    useEffect(() => {
        if (!dataReady) return
        const consider = createFilterFn(plantSetRef.current)
        const inScope = (ref) => ref.current.filter((a) => a.status !== 'Retired' && consider(a.plantCode))
        const peopleInScope = (people) => people.filter((o) => consider(o.operatorPlant) || consider(o.trainerPlant))
        const idsInShop = (ref) =>
            ref.current
                .filter((a) => a.status === 'In Shop')
                .map((a) => a.id)
                .join(',')
        setShopMixerIds(idsInShop(mixers))
        setShopTractorIds(idsInShop(tractors))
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
        plantSetRef,
        stats,
        statusDates,
        tractors,
        trailers,
        trainingOperators
    ])

    return queue
}
