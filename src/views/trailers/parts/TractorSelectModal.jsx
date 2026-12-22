import React from 'react'

import AssetAssigneeModal from '../../../components/assets/AssetAssigneeModal'

/** Picks a tractor for a trailer. Those on another trailer count as assigned. */
function TractorSelectModal({
    isOpen,
    onClose,
    onSelect,
    currentValue,
    trailers,
    assignedPlant,
    readOnly,
    tractors,
    onRefresh,
    trailerId
}) {
    function isTractorAssigned(tractorId) {
        if (!tractorId || tractorId === '0' || !Array.isArray(trailers)) return false
        return trailers.some((trailer) => trailer.assignedTractor === tractorId && trailer.id !== trailerId)
    }
    const items = (tractors || []).map((tractor) => {
        const assigned = isTractorAssigned(tractor.id)
        return {
            assigned,
            busy: assigned,
            detail: [
                tractor.assignedPlant && `Plant ${tractor.assignedPlant}`,
                tractor.status && tractor.status !== 'Active' && tractor.status,
                assigned && 'Already assigned'
            ]
                .filter(Boolean)
                .join(' · '),
            id: tractor.id,
            searchKeys: [tractor.truckNumber, tractor.assignedPlant],
            sortKey: tractor.truckNumber || '',
            title: `Tractor #${tractor.truckNumber || 'Unknown'}`
        }
    })
    return (
        <AssetAssigneeModal
            assignedPlant={assignedPlant}
            currentValue={currentValue}
            emptyIcon="fa-truck"
            emptyText="Try adjusting your search."
            emptyTitle="No tractors found"
            isOpen={isOpen}
            items={items}
            noun="tractor"
            onClose={onClose}
            onRefresh={onRefresh}
            onSelect={onSelect}
            readOnly={readOnly}
        />
    )
}
export default TractorSelectModal
