import { useCallback, useEffect, useMemo, useState } from 'react'

import { usePreferences } from '../../hooks/preferences/usePreferences'
import { MixerService } from '../../services/mixers/MixerService'
import { OperatorService } from '../../services/operators/OperatorService'
import { PlantService } from '../../services/plants/PlantService'
import { UserService } from '../../services/users/UserService'
import { isResolvedComment } from '../../utils/notes/StaleNoteUtility'

/** Loads everything the mixer page needs (mixer, operators, plants, comments, issues, region and
 *  delete permission) and returns it with setters. `fleetRef` keeps the lists every truck shares, for
 *  a page that goes from truck to truck; its owner empties it when a truck changes. */
export default function useMixerDetailData(mixerId, fleetRef) {
    const { preferences } = usePreferences()
    const [mixer, setMixer] = useState(null)
    const [operators, setOperators] = useState([])
    const [plants, setPlants] = useState([])
    const [mixers, setMixers] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [updatedByEmail, setUpdatedByEmail] = useState(null)
    const [canDeleteMixer, setCanDeleteMixer] = useState(false)
    const [regionPlantCodes, setRegionPlantCodes] = useState(new Set())
    const [currentRegion, setCurrentRegion] = useState(null)
    const [comments, setComments] = useState(null)
    const [issues, setIssues] = useState(null)
    const [initialMixer, setInitialMixer] = useState(null)

    useEffect(() => {
        let cancelled = false
        async function fetchData() {
            setIsLoading(true)
            try {
                const fleet =
                    fleetRef?.current ??
                    Promise.all([
                        OperatorService.fetchOperators(),
                        PlantService.fetchPlants(),
                        MixerService.getAllMixers()
                    ])
                if (fleetRef) fleetRef.current = fleet
                const [mixerData, [operatorsData, plantsData, allMixers]] = await Promise.all([
                    MixerService.fetchMixerById(mixerId),
                    fleet
                ])
                if (cancelled) return
                setMixer(mixerData)
                setOperators(operatorsData)
                setPlants(plantsData)
                setMixers(allMixers)
                setInitialMixer(mixerData)
                document.documentElement.style.setProperty('--rating-value', mixerData?.cleanlinessRating || 0)
                if (mixerData?.updatedBy) {
                    try {
                        const userName = await UserService.getUserDisplayName(mixerData.updatedBy)
                        if (!cancelled) setUpdatedByEmail(userName)
                    } catch {
                        if (!cancelled) setUpdatedByEmail('Unknown User')
                    }
                }
            } catch {
                // The page shows a missing mixer as not found. A failed list must not be kept.
                if (fleetRef) fleetRef.current = null
            } finally {
                if (!cancelled) setIsLoading(false)
            }
        }
        fetchData()
        return () => {
            cancelled = true
        }
    }, [fleetRef, mixerId])

    useEffect(() => {
        let cancelled = false
        async function checkDeletePermission() {
            try {
                const currentUser = await UserService.getCurrentUser()
                const userId = currentUser?.id || currentUser
                if (!userId) {
                    if (!cancelled) setCanDeleteMixer(false)
                    return
                }
                const hasPermission = await UserService.hasPermission(userId, 'detailview.delete')
                if (!cancelled) setCanDeleteMixer(hasPermission)
            } catch {
                if (!cancelled) setCanDeleteMixer(false)
            }
        }
        checkDeletePermission()
        return () => {
            cancelled = true
        }
    }, [])

    useEffect(() => {
        let cancelled = false
        async function loadAllowedPlants() {
            let regionCode = preferences.selectedRegion?.code || ''
            try {
                if (!regionCode) {
                    const user = await UserService.getCurrentUser()
                    const uid = user?.id || ''
                    if (uid) {
                        const profilePlant = await UserService.getUserPlant(uid)
                        const plantCode =
                            typeof profilePlant === 'string'
                                ? profilePlant
                                : profilePlant?.plant_code || profilePlant?.plantCode || ''
                        if (plantCode) {
                            const regions = await PlantService.fetchRegionsByPlantCode(plantCode)
                            const region = Array.isArray(regions) && regions.length ? regions[0] : null
                            regionCode = region ? region.regionCode || region.region_code || '' : ''
                        }
                    }
                }
                if (!regionCode) {
                    if (!cancelled) setRegionPlantCodes(new Set())
                    return
                }
                const regionPlants = await PlantService.fetchRegionPlants(regionCode)
                if (cancelled) return
                const codes = new Set(
                    regionPlants
                        .map((p) =>
                            String(p.plantCode || p.plant_code || '')
                                .trim()
                                .toUpperCase()
                        )
                        .filter(Boolean)
                )
                setRegionPlantCodes(codes)
            } catch {
                if (!cancelled) setRegionPlantCodes(new Set())
            }
        }
        loadAllowedPlants()
        return () => {
            cancelled = true
        }
    }, [preferences.selectedRegion?.code])

    /** Loads the open comments and issues, newest first, and returns them. Either is undefined when
     *  it could not be loaded. */
    const refreshNotes = useCallback(async () => {
        const [commentRows, issueRows] = await Promise.all([
            MixerService.fetchComments(mixerId).catch(() => undefined),
            MixerService.fetchIssues(mixerId).catch(() => undefined)
        ])
        const notes = { comments: toOpenComments(commentRows), issues: toOpenIssues(issueRows) }
        setComments(notes.comments)
        setIssues(notes.issues)
        return notes
    }, [mixerId])

    useEffect(() => {
        refreshNotes()
    }, [refreshNotes])

    useEffect(() => {
        let cancelled = false
        if (!mixer?.assignedPlant) return undefined
        PlantService.fetchRegionsByPlantCode(mixer.assignedPlant)
            .then((regions) => {
                if (cancelled) return
                setCurrentRegion(regions && regions.length > 0 ? regions[0].regionCode : null)
            })
            .catch(() => {
                if (!cancelled) setCurrentRegion(null)
            })
        return () => {
            cancelled = true
        }
    }, [mixer?.assignedPlant])

    const filteredPlants = useMemo(() => {
        if (!regionPlantCodes || regionPlantCodes.size === 0) return []
        return plants.filter((p) =>
            regionPlantCodes.has(
                String(p.plantCode || p.plant_code || '')
                    .trim()
                    .toUpperCase()
            )
        )
    }, [plants, regionPlantCodes])

    return {
        canDeleteMixer,
        comments,
        currentRegion,
        filteredPlants,
        initialMixer,
        isLoading,
        issues,
        mixer,
        mixers,
        operators,
        plants,
        refreshNotes,
        setMixer,
        setOperators,
        setUpdatedByEmail,
        updatedByEmail
    }
}

const newestFirst = (a, b) => new Date(b.createdAt) - new Date(a.createdAt)

const toOpenComments = (rows) =>
    rows
        ?.filter((row) => !isResolvedComment(row))
        .map((row) => ({ createdAt: row.createdAt || row.created_at, id: row.id, text: row.text }))
        .sort(newestFirst)

const toOpenIssues = (rows) =>
    rows
        ?.filter((row) => row.issue && !row.time_completed)
        .map((row) => ({ createdAt: row.time_created, id: row.id, severity: row.severity, text: row.issue }))
        .sort(newestFirst)
