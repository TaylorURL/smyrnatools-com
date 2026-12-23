import React, { useMemo } from 'react'

import YardFleet from '../../../components/yards/YardFleet'
import { YARD_FLEETS } from '../../../constants/yards/YardBoardConstants'
import YardBoardUtility from '../../../utils/yards/YardBoardUtility'

/** The board view of an asset list: the filtered trucks at their plants. `isPartial` is true while
 *  a filter other than the plant hides some trucks, since a plant's running count and driver gap
 *  would then be wrong. */
export default function AssetYardSection({
    fleetKey,
    isPartial,
    items,
    modalsRef,
    onSelectItem,
    onVerify,
    operators,
    plants
}) {
    const fleet = YARD_FLEETS[fleetKey]
    const plantList = useMemo(() => YardBoardUtility.toPlantList(plants), [plants])
    const tags = useMemo(() => {
        const driverById = new Map(operators.map((operator) => [operator.employeeId, operator]))
        return items.map((item) =>
            YardBoardUtility.createTag(fleet, item, {
                comments: item.commentsCount,
                driver: driverById.get(item.assignedOperator),
                issues: Number(item.openIssuesCount || 0),
                since: item.statusChangedAt || item.createdAt
            })
        )
    }, [fleet, items, operators])
    return (
        <div className="mb-6 px-4 md:px-6">
            <YardFleet
                fleet={fleet}
                isPartial={isPartial}
                items={items}
                modalsRef={modalsRef}
                onOpenRecord={onSelectItem}
                onVerify={onVerify}
                operators={operators}
                plants={plantList}
                tags={tags}
            />
        </div>
    )
}
