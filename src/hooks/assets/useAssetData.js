import { useCallback, useEffect, useRef, useState } from 'react'

import { createRealtimeChannel, Database, subscribeRealtimeChannel } from '../../services/database/DatabaseService'
import { OperatorService } from '../../services/operators/OperatorService'
import { PlantService } from '../../services/plants/PlantService'

/** Loads and live-updates the assets for AssetView; `config` says which type. With VIN search,
 *  `items` may hold VIN results and `allItems` keeps the region's list to restore after. */
export default function useAssetData({
    config,
    onResetSelectedPlant,
    preferences,
    searchText,
    selectedPlant,
    updateFilterRef
}) {
    const { service } = config

    const [allItems, setAllItems] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [isRegionLoading, setIsRegionLoading] = useState(false)
    const [items, setItems] = useState([])
    const [itemsLoaded, setItemsLoaded] = useState(false)
    const [operators, setOperators] = useState([])
    const [operatorsLoaded, setOperatorsLoaded] = useState(false)
    const [plants, setPlants] = useState([])
    const [regionPlantCodes, setRegionPlantCodes] = useState(null)
    const [tractors, setTractors] = useState([])

    // Refs keep the fetch functions stable when operators or the region change. Each load also
    // compares the region it started with, so a slow reply can't replace a newer region's list.
    const operatorsRef = useRef(operators)
    operatorsRef.current = operators
    const regionCodeRef = useRef(preferences.selectedRegion?.code)
    regionCodeRef.current = preferences.selectedRegion?.code

    const attachIsVerified = useCallback(
        (obj) => {
            if (!obj || !config.attachIsVerified) return obj
            return config.attachIsVerified(obj)
        },
        [config]
    )

    const loadDetailCounts = useCallback(
        async (itemsList) => {
            if (!itemsList?.length) return
            const ids = itemsList.map((p) => p.id).filter(Boolean)
            if (!ids.length) return
            const regionCode = regionCodeRef.current
            try {
                const [commentsCounts, issuesCounts] = await Promise.all([
                    service.fetchAllCommentsCounts(ids),
                    service.fetchAllIssuesCounts(ids)
                ])
                if (regionCodeRef.current !== regionCode) return
                const mergeCounts = (prev) =>
                    prev.map((p) => ({
                        ...p,
                        commentsCount: commentsCounts[p.id] || 0,
                        openIssuesCount: issuesCounts[p.id] || 0
                    }))
                setItems(mergeCounts)
                if (config.hasVinSearch) setAllItems(mergeCounts)
            } catch (e) {
                console.error(`Error loading ${config.singularLabel} details:`, e)
            }
        },
        [config.hasVinSearch, config.singularLabel, service]
    )

    // Some types fix stale verification data while loading; if anything was fixed, load again.
    const runVerificationCheck = useCallback(
        async (itemsToCheck) => {
            if (!config.verification?.cleanupCheck || !itemsToCheck?.length) return
            try {
                const result = await config.verification.cleanupCheck(itemsToCheck, operatorsRef.current)
                if (result.fixed > 0) {
                    const regionCode = regionCodeRef.current
                    const codes = await PlantService.getAllowedPlantCodes(regionCode)
                    const refreshed = config.fetchItems ? await config.fetchItems(codes) : await service.fetchAll(codes)
                    if (regionCodeRef.current !== regionCode) return
                    setItems(refreshed)
                    if (config.hasVinSearch) setAllItems(refreshed)
                    loadDetailCounts(refreshed)
                }
            } catch {
                // Best-effort repair: a failure leaves the already-rendered
                // list intact rather than disrupting the view.
            }
        },
        [config, loadDetailCounts, service]
    )

    const fetchAllItems = useCallback(
        async (codes) => {
            const regionCode = regionCodeRef.current
            try {
                const rawItems = config.fetchItems ? await config.fetchItems(codes) : await service.fetchAll(codes)
                const list = Array.isArray(rawItems) ? rawItems : []

                // Cleanup can change rows (placeholder operator ids become null), so reload after.
                if (config.postFetchCleanup) {
                    const cleanupResult = await config.postFetchCleanup(list)
                    if (cleanupResult.fixed > 0) {
                        const refreshed = config.fetchItems
                            ? await config.fetchItems(codes)
                            : await service.fetchAll(codes)
                        if (regionCodeRef.current !== regionCode) return
                        setItems(refreshed)
                        if (config.hasVinSearch) setAllItems(refreshed)
                        setItemsLoaded(true)
                        loadDetailCounts(refreshed)
                        setTimeout(() => runVerificationCheck(refreshed), 1000)
                        return
                    }
                }

                if (regionCodeRef.current !== regionCode) return
                setItems(list)
                if (config.hasVinSearch) setAllItems(list)
                setItemsLoaded(true)
                loadDetailCounts(list)
                if (config.verification?.cleanupCheck) {
                    setTimeout(() => runVerificationCheck(list), 1000)
                }
            } catch (error) {
                console.error(`[ASSET VIEW] Error fetching ${config.pluralLabel}:`, error)
                if (regionCodeRef.current !== regionCode) return
                setItems([])
                if (config.hasVinSearch) setAllItems([])
            }
        },
        [config, loadDetailCounts, runVerificationCheck, service]
    )

    // Add each operator's comment count here once instead of fetching it per row.
    const fetchOperators = useCallback(async () => {
        if (!config.hasOperatorAssignment) return
        try {
            const data = await OperatorService.fetchOperators()
            const ops = Array.isArray(data) ? data : []
            const ids = ops.map((op) => op.employeeId).filter(Boolean)
            if (ids.length) {
                const counts = await OperatorService.fetchAllCommentsCounts(ids)
                ops.forEach((op) => {
                    op.commentsCount = counts[op.employeeId] || 0
                })
            }
            setOperators(ops)
            setOperatorsLoaded(true)
        } catch {
            setOperators([])
        }
    }, [config.hasOperatorAssignment])

    // Only trailers declare a tractor assignment; every other asset type
    // leaves this list empty.
    const fetchTractors = useCallback(async () => {
        if (!config.hasTractorAssignment) return
        try {
            const data = await config.fetchTractors()
            setTractors(Array.isArray(data) ? data : [])
        } catch {
            setTractors([])
        }
    }, [config])

    const fetchPlants = useCallback(async (codes) => {
        const regionCode = regionCodeRef.current
        try {
            if (regionCode) {
                // Only the region's plant list includes districts, which the district filter needs.
                const regionData = await PlantService.fetchRegionPlants(regionCode)
                if (regionCodeRef.current !== regionCode) return
                setPlants(Array.isArray(regionData) ? regionData : [])
            } else {
                const data = await PlantService.fetchPlants(codes)
                if (regionCodeRef.current !== regionCode) return
                setPlants(Array.isArray(data) ? data : [])
            }
        } catch {
            if (regionCodeRef.current === regionCode) setPlants([])
        }
    }, [])

    const handleRealtimeUpdate = useCallback(
        (eventType, data) => {
            const updateItemInList = (setter) => {
                setter((prev) => {
                    if (eventType === 'UPDATE' && data.new) {
                        return prev.map((item) => {
                            if (item.id !== data.new.id) return item
                            const patched = { ...item }
                            for (const [dbCol, modelProp] of Object.entries(config.realtimeFieldMap)) {
                                if (data.new[dbCol] !== undefined) {
                                    patched[modelProp] = data.new[dbCol] ?? item[modelProp]
                                }
                            }
                            return attachIsVerified(patched)
                        })
                    }
                    if (eventType === 'INSERT' && data.new) {
                        if (regionPlantCodes && !regionPlantCodes.has(data.new.assigned_plant)) return prev
                        if (prev.some((p) => p.id === data.new.id)) return prev
                        const newItem = {
                            createdAt: data.new.created_at ?? new Date().toISOString(),
                            id: data.new.id
                        }
                        for (const [dbCol, modelProp] of Object.entries(config.realtimeFieldMap)) {
                            newItem[modelProp] = data.new[dbCol] ?? ''
                        }
                        return [...prev, attachIsVerified(newItem)]
                    }
                    if (eventType === 'DELETE' && data.old) {
                        return prev.filter((item) => item.id !== data.old.id)
                    }
                    return prev
                })
            }
            updateItemInList(setItems)
            if (config.hasVinSearch) updateItemInList(setAllItems)
        },
        [attachIsVerified, config.hasVinSearch, config.realtimeFieldMap, regionPlantCodes]
    )

    // A ref, so a region change doesn't rebuild the channel and miss events meanwhile.
    const handleRealtimeUpdateRef = useRef(handleRealtimeUpdate)
    handleRealtimeUpdateRef.current = handleRealtimeUpdate

    // A rejoined channel doesn't replay missed events, so reload the list then. A ref for the
    // same reason as above.
    const refetchItemsRef = useRef(null)
    refetchItemsRef.current = () => fetchAllItems(regionPlantCodes)

    // The list and statistics pages can both run this for the same type at once, so each
    // subscription needs its own topic.
    useEffect(() => {
        const channel = subscribeRealtimeChannel(
            createRealtimeChannel(config.channelName).on(
                'postgres_changes',
                { event: '*', schema: 'public', table: config.tableName },
                (payload) => {
                    handleRealtimeUpdateRef.current(payload.eventType, { new: payload.new, old: payload.old })
                }
            ),
            // A channel that is reconnecting logs a note; an error is logged only when it
            // never comes back.
            (reason, { recovering }) =>
                recovering
                    ? console.warn(`${config.singularLabel} realtime updates interrupted, reconnecting: ${reason}`)
                    : console.error(`${config.singularLabel} realtime subscription error: ${reason}`),
            () => refetchItemsRef.current?.()
        )
        return () => Database.removeChannel(channel)
    }, [config.channelName, config.singularLabel, config.tableName])

    // Depend only on the region. Each run reloads everything, so depending on all preferences
    // would reload on every filter change and pile up requests until some time out.
    useEffect(() => {
        async function fetchAllData() {
            const regionCode = preferences.selectedRegion?.code
            setIsLoading(true)
            try {
                const codes = await PlantService.getAllowedPlantCodes(regionCode)
                if (regionCodeRef.current !== regionCode) return
                setRegionPlantCodes(codes)
                const promises = [fetchAllItems(codes), fetchPlants(codes)]
                if (config.hasOperatorAssignment) promises.push(fetchOperators())
                if (config.hasTractorAssignment) promises.push(fetchTractors())
                await Promise.all(promises)
            } finally {
                if (regionCodeRef.current === regionCode) setIsLoading(false)
            }
        }
        fetchAllData()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [preferences.selectedRegion?.code])

    useEffect(() => {
        let cancelled = false
        async function loadAllowedPlants() {
            const code = preferences.selectedRegion?.code
            if (code) setIsRegionLoading(true)
            try {
                const codes = await PlantService.getAllowedPlantCodes(code)
                if (cancelled) return
                setRegionPlantCodes(codes)
                // Clear a selected plant that isn't in the new region, or the list would be empty.
                const sel = String(selectedPlant || '')
                    .trim()
                    .toUpperCase()
                if (sel && codes && !codes.has(sel)) {
                    onResetSelectedPlant?.()
                    updateFilterRef.current?.('selectedPlant', '')
                }
            } catch {
                if (!cancelled) setRegionPlantCodes(null)
            } finally {
                if (!cancelled) setIsRegionLoading(false)
            }
        }
        loadAllowedPlants()
        return () => {
            cancelled = true
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [preferences.selectedRegion?.code])

    // A 17-character search is a VIN: look it up on the server, then keep only this region's
    // results. Shorter searches filter the loaded list.
    useEffect(() => {
        if (!config.hasVinSearch || !config.vinSearchFn) return

        let cancelled = false
        async function searchByVin() {
            const normalizedSearch = searchText.trim().toLowerCase().replace(/\s+/g, '')
            if (normalizedSearch.length >= 17 && /^[a-z0-9]+$/i.test(normalizedSearch)) {
                setIsLoading(true)
                try {
                    const vinItems = await config.vinSearchFn(normalizedSearch)
                    if (cancelled) return
                    const filtered = regionPlantCodes
                        ? vinItems.filter((m) =>
                              regionPlantCodes.has(
                                  String(m.assignedPlant || '')
                                      .trim()
                                      .toUpperCase()
                              )
                          )
                        : vinItems
                    setItems(filtered)
                    setItemsLoaded(true)
                } catch {
                    // Leave the current list in place; an empty result would
                    // read as "no such VIN" rather than a failed lookup.
                } finally {
                    setIsLoading(false)
                }
            } else {
                setItems(allItems)
            }
        }

        if (searchText.trim().length >= 1) {
            searchByVin()
        } else {
            setItems(allItems)
        }
        return () => {
            cancelled = true
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchText, allItems, regionPlantCodes])

    return {
        allItems,
        fetchAllItems,
        isLoading,
        isRegionLoading,
        items,
        itemsLoaded,
        operators,
        operatorsLoaded,
        plants,
        regionPlantCodes,
        setAllItems,
        setIsLoading,
        setItems,
        tractors
    }
}
