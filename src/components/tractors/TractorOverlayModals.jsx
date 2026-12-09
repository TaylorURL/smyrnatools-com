import React from 'react'

import { TractorService } from '../../services/tractors/TractorService'
import PlantDropdownModal from '../plants/PlantDropdownModal'
import CommentModalSection from '../sections/CommentModalSection'
import HistoryViewSection from '../sections/HistoryViewSection'
import IssueModalSection from '../sections/IssueModalSection'

/**
 * Modals rendered as direct siblings of <DetailViewSection> (above it in the
 * tree): history, comments, issues, plant picker.
 */
export function TractorOverlayModals({
    filteredPlants,
    setAssignedPlant,
    setShowComments,
    setShowHistory,
    setShowIssues,
    setShowPlantModal,
    showComments,
    showHistory,
    showIssues,
    showPlantModal,
    tractor,
    tractorId
}) {
    return (
        <>
            {showHistory && <HistoryViewSection item={tractor} onClose={() => setShowHistory(false)} type="tractor" />}
            {showComments && (
                <CommentModalSection
                    itemId={tractorId}
                    itemNumber={tractor?.truckNumber}
                    itemType="Tractor"
                    onClose={() => setShowComments(false)}
                    service={TractorService}
                />
            )}
            {showIssues && (
                <IssueModalSection
                    itemId={tractorId}
                    itemNumber={tractor?.truckNumber}
                    itemType="Tractor"
                    onClose={() => setShowIssues(false)}
                    service={TractorService}
                />
            )}
            {showPlantModal && (
                <PlantDropdownModal
                    isOpen={showPlantModal}
                    onClose={() => setShowPlantModal(false)}
                    plants={filteredPlants}
                    onSelect={setAssignedPlant}
                />
            )}
        </>
    )
}
