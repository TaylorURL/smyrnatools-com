import { useCallback, useEffect, useRef, useState } from 'react'

import { MixerService } from '../../services/mixers/MixerService'
import { OperatorService } from '../../services/operators/OperatorService'
import { PlantService } from '../../services/plants/PlantService'
import { TractorService } from '../../services/tractors/TractorService'
import { filterByRegionCodes } from '../../utils/assets/BaseAssetUtility'

const ONE_HOUR_MS = 3600000

/** The last list saved on this device, limited to `codes`; empty when there is none or it is over an hour old. */
const readCachedOperators = (codes) => {
    const cachedData = localStorage.getItem('cachedOperators')
    const cacheDate = localStorage.getItem('cachedOperatorsDate')
    if (!cachedData || !cacheDate) return []
    if (new Date(cacheDate).getTime() <= Date.now() - ONE_HOUR_MS) return []
    return filterByRegionCodes(JSON.parse(cachedData), codes, 'plantCode')
}
const writeCachedOperators = (operators) => {
    try {
        localStorage.setItem('cachedOperators', JSON.stringify(operators))
        localStorage.setItem('cachedOperatorsDate', new Date().toISOString())
    } catch {
        // Storage full or blocked: the next failed load has no saved list to show.
    }
}

/** Owns every fetch OperatorsView needs, including the 1-hour localStorage
 *  cache the operators list falls back to when the network is unavailable. */
export default function useOperatorsData(regionCode) {
    const [operators, setOperators] = useState([])
    const [plants, setPlants] = useState([])
    const [trainers, setTrainers] = useState([])
    const [mixers, setMixers] = useState([])
    const [tractors, setTractors] = useState([])
    const [regionPlantCodes, setRegionPlantCodes] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    // The newest load, so a slow answer for the last region never replaces this one's.
    const loadRunRef = useRef(0)

    const fetchCommentCounts = useCallback(async (operatorsList) => {
        if (!operatorsList || operatorsList.length === 0) return
        const operatorIds = operatorsList.map((op) => op.employeeId).filter(Boolean)
        if (operatorIds.length === 0) return
        try {
            const commentsCounts = await OperatorService.fetchAllCommentsCounts(operatorIds)
            setOperators((prev) =>
                prev.map((op) => ({
                    ...op,
                    commentsCount: commentsCounts[op.employeeId] || 0
                }))
            )
        } catch (e) {
            console.error('Error loading operator comment counts:', e)
        }
    }, [])

    const fetchOperators = useCallback(
        async (codes) => {
            const run = loadRunRef.current
            let data
            try {
                data = await OperatorService.loadOperators(codes)
                writeCachedOperators(data)
            } catch (e) {
                console.error('Failed to fetch operators:', e)
                data = readCachedOperators(codes)
            }
            if (run !== loadRunRef.current) return
            setOperators(data)
            fetchCommentCounts(data)
        },
        [fetchCommentCounts]
    )

    const fetchAllData = useCallback(async () => {
        const run = ++loadRunRef.current
        const ifNewest = (set) => (value) => {
            if (run === loadRunRef.current) set(value)
        }
        setIsLoading(true)
        try {
            const codes = await PlantService.getAllowedPlantCodes(regionCode)
            if (run !== loadRunRef.current) return
            setRegionPlantCodes(codes)
            await Promise.all([
                fetchOperators(codes),
                PlantService.fetchPlants(codes)
                    .catch(() => [])
                    .then(ifNewest(setPlants)),
                OperatorService.fetchTrainers()
                    .catch(() => [])
                    .then(ifNewest(setTrainers)),
                MixerService.fetchMixers(codes)
                    .catch(() => [])
                    .then(ifNewest(setMixers)),
                TractorService.fetchTractors(codes)
                    .catch(() => [])
                    .then(ifNewest(setTractors))
            ])
        } catch {
        } finally {
            ifNewest(setIsLoading)(false)
        }
    }, [regionCode, fetchOperators])

    useEffect(() => {
        fetchAllData()
    }, [fetchAllData])

    return {
        fetchAllData,
        fetchOperators,
        isLoading,
        mixers,
        operators,
        plants,
        regionPlantCodes,
        setOperators,
        setRegionPlantCodes,
        tractors,
        trainers
    }
}
