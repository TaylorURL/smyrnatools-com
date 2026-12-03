import React from 'react'

import PlantDropdownModal from '../../../../components/plants/PlantDropdownModal'
import CommentModalSection from '../../../../components/sections/CommentModalSection'
import HistoryViewSection from '../../../../components/sections/HistoryViewSection'
import IssueModalSection from '../../../../components/sections/IssueModalSection'
import VerificationRequirementsModal from '../../../../components/verifications/VerificationRequirementsModal'
import { EquipmentService } from '../../../../services/equipment/EquipmentService'

/**
 * Renders the five overlay modals used by the equipment detail view:
 * history, comments, issues, plant picker, and the verification
 * requirements modal that gates verifying with missing fields.
 */
export default function EquipmentDetailModals({
    equipment,
    equipmentId,
    filteredPlants,
    handleSaveAndVerify,
    lastServiceDate,
    make,
    missingFields,
    model,
    setAssignedPlant,
    setLastServiceDate,
    setMake,
    setModel,
    setShowComments,
    setShowHistory,
    setShowIssues,
    setShowMissingFieldsModal,
    setShowPlantModal,
    setYear,
    showComments,
    showHistory,
    showIssues,
    showMissingFieldsModal,
    showPlantModal,
    status,
    year
}) {
    return (
        <>
            {showHistory && (
                <HistoryViewSection item={equipment} onClose={() => setShowHistory(false)} type="equipment" />
            )}
            {showComments && (
                <CommentModalSection
                    itemId={equipmentId}
                    itemNumber={equipment?.identifyingNumber}
                    itemType="Equipment"
                    onClose={() => setShowComments(false)}
                    service={EquipmentService}
                />
            )}
            {showIssues && (
                <IssueModalSection
                    itemId={equipmentId}
                    itemNumber={equipment?.identifyingNumber}
                    itemType="Equipment"
                    onClose={() => setShowIssues(false)}
                    service={EquipmentService}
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
            {showMissingFieldsModal && (
                <VerificationRequirementsModal
                    open={showMissingFieldsModal}
                    onClose={() => setShowMissingFieldsModal(false)}
                    onSaveAndVerify={handleSaveAndVerify}
                    missingFields={missingFields}
                    make={make}
                    model={model}
                    year={year}
                    lastServiceDate={lastServiceDate}
                    setMake={setMake}
                    setModel={setModel}
                    setYear={setYear}
                    setLastServiceDate={setLastServiceDate}
                    itemType="Equipment"
                    itemId={equipment?.id}
                    service={EquipmentService}
                    status={status}
                />
            )}
        </>
    )
}
