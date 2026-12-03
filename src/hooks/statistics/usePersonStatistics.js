import { useMemo } from 'react'

import {
    computeAvailablePlantCodes,
    computeHiringTraining,
    computeLastLoginDistribution,
    computeLowestRatedOperators,
    computeManagerCoverage,
    computePersonSummary,
    computeRatingDistribution,
    computeStaleManagers,
    isExcludedManager,
    RETIRED_STATUSES
} from '../../utils/statistics/PersonStatisticsUtility'

/** Statistics for operators or managers (`kind`), shaped like `useAssetStatistics` so the same
 *  charts work. Computed only from the items passed in; nothing is fetched. */
export default function usePersonStatistics({ dateRange, items, kind, plants, regionPlantCodes, selectedPlant }) {
    const isOperators = kind === 'operators'

    const plantNames = useMemo(() => {
        const map = new Map()
        plants?.forEach((p) => {
            const code = p?.plantCode || p?.code
            if (code) map.set(String(code).trim().toUpperCase(), p?.name || p?.plantName || code)
        })
        return map
    }, [plants])

    /** Region and plant filter only, no dates, for lists that always show the current state (like
     *  Pending Starts). */
    const regionPlantScopedItems = useMemo(() => {
        if (!Array.isArray(items)) return []
        const upper = (v) =>
            String(v || '')
                .trim()
                .toUpperCase()
        const plant = upper(selectedPlant)
        return items.filter((person) => {
            const personPlant = upper(person.plantCode)
            if (regionPlantCodes && regionPlantCodes.size > 0 && personPlant && !regionPlantCodes.has(personPlant)) {
                return false
            }
            if (plant && plant !== 'ALL' && personPlant !== plant) return false
            return true
        })
    }, [items, regionPlantCodes, selectedPlant])

    const dateRangeStartTime = useMemo(
        () => (dateRange?.start ? new Date(`${dateRange.start}T00:00:00`).getTime() : null),
        [dateRange?.start]
    )
    const dateRangeEndTime = useMemo(
        () => (dateRange?.end ? new Date(`${dateRange.end}T23:59:59.999`).getTime() : null),
        [dateRange?.end]
    )

    const isWithinRange = useMemo(() => {
        if (dateRangeStartTime == null || dateRangeEndTime == null) return null
        return (iso) => {
            if (!iso) return false
            const t = new Date(iso).getTime()
            if (!Number.isFinite(t)) return false
            return t >= dateRangeStartTime && t <= dateRangeEndTime
        }
    }, [dateRangeEndTime, dateRangeStartTime])

    /** The items above, also filtered by the date range, for sections about activity in the
     *  period. Hiring & Training uses the list above with its own date filters instead. */
    const scopedItems = useMemo(() => {
        if (!isWithinRange) return regionPlantScopedItems
        return regionPlantScopedItems.filter((person) => {
            const activity = person.updatedAt || person.createdAt || person.lastLoginAt || null
            return isWithinRange(activity)
        })
    }, [isWithinRange, regionPlantScopedItems])

    /** Active people: operators minus Terminated and No Hire; managers minus Guest, Terminated and
     *  anyone with no plant. Sections about the excluded ones read `scopedItems`. */
    const activeItems = useMemo(() => {
        if (isOperators) {
            return scopedItems.filter((person) => !RETIRED_STATUSES.includes(person.status))
        }
        return scopedItems.filter((person) => !isExcludedManager(person))
    }, [isOperators, scopedItems])

    /** Headline numbers: counts, missing data, plants, and rating or last login. Terminated and No
     *  Hire operators count only in `retiredCount`. */
    const summary = useMemo(
        () => computePersonSummary({ activeItems, isOperators, scopedItemsLength: scopedItems.length }),
        [activeItems, isOperators, scopedItems.length]
    )

    /** Count per operator status. Managers have no status, so it is empty for them. */
    const statusDistribution = useMemo(() => {
        if (!isOperators) return []
        const counts = new Map()
        scopedItems.forEach((person) => {
            const label = person.status || 'Unknown'
            counts.set(label, (counts.get(label) || 0) + 1)
        })
        return [...counts.entries()].map(([label, count]) => ({ count, label })).sort((a, b) => b.count - a.count)
    }, [isOperators, scopedItems])

    /** Count per position (operators) or role (managers), active people only. */
    const roleDistribution = useMemo(() => {
        const counts = new Map()
        activeItems.forEach((person) => {
            const label = isOperators ? person.position || 'Unassigned' : person.roleName || 'No Role'
            counts.set(label, (counts.get(label) || 0) + 1)
        })
        return [...counts.entries()].map(([label, count]) => ({ count, label })).sort((a, b) => b.count - a.count)
    }, [activeItems, isOperators])

    /** Active people per plant, plus trainers for operators. */
    const perPlant = useMemo(() => {
        const map = new Map()
        activeItems.forEach((person) => {
            const code =
                String(person.plantCode || '')
                    .trim()
                    .toUpperCase() || 'UNASSIGNED'
            if (!map.has(code)) {
                map.set(code, {
                    active: 0,
                    code,
                    name: plantNames.get(code) || code,
                    total: 0,
                    trainers: 0
                })
            }
            const row = map.get(code)
            row.total += 1
            row.active += 1
            if (isOperators && person.isTrainer) row.trainers += 1
        })
        return [...map.values()].sort((a, b) => b.active - a.active || a.code.localeCompare(b.code))
    }, [activeItems, isOperators, plantNames])

    /** Operator hiring and training (see `computeHiringTraining`). Current lists ignore dates;
     *  counts for the period filter by event date. */
    const hiringTraining = useMemo(
        () => (isOperators ? computeHiringTraining({ isWithinRange, perPlant, regionPlantScopedItems }) : null),
        [isOperators, isWithinRange, perPlant, regionPlantScopedItems]
    )

    /** Operators per rating, rounded to whole stars. Unrated and inactive operators are left out. */
    const ratingDistribution = useMemo(
        () => (isOperators ? computeRatingDistribution(activeItems) : []),
        [activeItems, isOperators]
    )

    /** Manager last-login histogram — bins recency of last login so it's
     *  obvious who hasn't been around in a while. */
    const lastLoginDistribution = useMemo(
        () => (isOperators ? [] : computeLastLoginDistribution(activeItems)),
        [activeItems, isOperators]
    )

    /** Stale managers — top 15 managers by days-since-last-login (or
     *  never). Useful for cleaning up dormant accounts. */
    const staleManagers = useMemo(
        () => (isOperators ? [] : computeStaleManagers(activeItems)),
        [activeItems, isOperators]
    )

    /** Lowest-rated operators — surfaces active operators with explicit low
     *  ratings (1–3 stars). Terminated / no-hire excluded. */
    const lowestRatedOperators = useMemo(
        () => (isOperators ? computeLowestRatedOperators(activeItems) : []),
        [activeItems, isOperators]
    )

    /** Manager coverage: plants with none or one, role tiers, new managers, logins and email
     *  domains. Null for operators. */
    const managerCoverage = useMemo(
        () => (isOperators ? null : computeManagerCoverage({ activeItems, perPlant, plantNames, regionPlantCodes })),
        [activeItems, isOperators, perPlant, plantNames, regionPlantCodes]
    )

    /** Available plants for the Statistics plant filter — only plants with
     *  at least one ACTIVE person show up. */
    const availablePlantCodes = useMemo(() => computeAvailablePlantCodes(activeItems), [activeItems])

    return {
        availablePlantCodes,
        hiringTraining,
        lastLoginDistribution,
        lowestRatedOperators,
        managerCoverage,
        perPlant,
        plantNames,
        ratingDistribution,
        roleDistribution,
        scopedItems,
        staleManagers,
        statusDistribution,
        summary
    }
}
