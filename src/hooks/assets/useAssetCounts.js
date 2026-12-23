import { useMemo } from 'react'

import AssetStatsUtility from '../../utils/statistics/AssetStatisticsUtility'

/** Counts for the asset page header: assets by status, and active operators without one.
 *  They follow the plant and region but not the status filter, so the summary stays whole. */
export default function useAssetCounts({ config, data, districtPlantCodes, filters }) {
    const unassignedActiveOperatorsCount = useMemo(() => {
        if (!config.operatorConfig) return 0

        // A district is not a plant code, so match on its list of plant codes instead.
        const effectivePlant = districtPlantCodes ? '' : filters.selectedPlant
        const effectiveRegionCodes = districtPlantCodes || data.regionPlantCodes

        const scopeOpts = {
            position: config.operatorConfig.position,
            regionPlantCodes: effectiveRegionCodes,
            selectedPlant: effectivePlant
        }
        return AssetStatsUtility.countUnassignedActiveOperators(data.items, data.operators, filters.searchText, {
            assignedOperatorField: config.operatorConfig.assignedField,
            assignedPlantField: 'assignedPlant',
            operatorIdField: 'employeeId',
            ...scopeOpts
        })
    }, [
        data.operators,
        data.items,
        districtPlantCodes,
        filters.selectedPlant,
        filters.searchText,
        data.regionPlantCodes,
        config.operatorConfig
    ])

    const { activeCount, shopCount, spareCount, totalCount } = useMemo(() => {
        if (!data.items?.length) return { activeCount: 0, shopCount: 0, spareCount: 0, totalCount: 0 }
        const q = filters.searchText.trim().toLowerCase()
        const scoped = data.items.filter((item) => {
            let matchesSearch = true
            if (q && config.searchFields) {
                matchesSearch = config.searchFields(item, q, {
                    operators: data.operators,
                    tractors: data.tractors
                })
            }
            const itemPlantCode = String(item.assignedPlant || '')
                .trim()
                .toUpperCase()
            const matchesPlant =
                !filters.selectedPlant ||
                filters.selectedPlant === 'All' ||
                (districtPlantCodes
                    ? districtPlantCodes.has(itemPlantCode)
                    : itemPlantCode === filters.selectedPlant.toUpperCase())
            const matchesRegion =
                !data.regionPlantCodes || data.regionPlantCodes.size === 0 || data.regionPlantCodes.has(itemPlantCode)
            return matchesSearch && matchesPlant && matchesRegion
        })
        const counts = AssetStatsUtility.getStatusCounts(scoped)
        return {
            activeCount: counts.Active || 0,
            shopCount: counts['In Shop'] || 0,
            spareCount: counts.Spare || 0,
            totalCount: counts.Total || 0
        }
    }, [
        data.items,
        data.operators,
        data.tractors,
        data.regionPlantCodes,
        filters.searchText,
        filters.selectedPlant,
        districtPlantCodes,
        config
    ])

    return {
        activeCount,
        shopCount,
        spareCount,
        totalCount,
        unassignedActiveOperatorsCount
    }
}
