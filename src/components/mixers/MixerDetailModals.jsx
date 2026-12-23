import React from 'react'

import { MixerService } from '../../services/mixers/MixerService'
import AssetStatsUtility from '../../utils/statistics/AssetStatisticsUtility'
import OperatorSelectModal from '../../views/mixers/parts/OperatorSelectModal'
import PlantDropdownModal from '../plants/PlantDropdownModal'
import CommentModalSection from '../sections/CommentModalSection'
import HistoryViewSection from '../sections/HistoryViewSection'
import IssueModalSection from '../sections/IssueModalSection'
import VerificationRequirementsModal from '../verifications/VerificationRequirementsModal'

/**
 * Renders every sibling/overlay modal for the mixer detail view. Keeps the
 * orchestrator's JSX focused on the form itself.
 */
export default function MixerDetailModals({
    assignedOperator,
    assignedPlant,
    canEditMixer,
    editState,
    filteredPlants,
    mixer,
    mixerId,
    mixers,
    missingFields,
    onCloseComments,
    onCloseHistory,
    onCloseIssues,
    onCloseMissingFieldsModal,
    onClosePlantModal,
    onCloseOperatorModal,
    onFetchOperatorsForModal,
    onIssuesChanged,
    onOperatorAssign,
    onSaveMissingFields,
    onSelectPlant,
    operatorModalOperators,
    showComments,
    showHistory,
    showIssues,
    showMissingFieldsModal,
    showOperatorModal,
    showPlantModal
}) {
    return (
        <>
            {showHistory && <HistoryViewSection item={mixer} onClose={onCloseHistory} type="mixer" />}
            {showComments && (
                <CommentModalSection
                    itemId={mixerId}
                    itemNumber={mixer?.truckNumber}
                    itemType="Mixer"
                    onClose={onCloseComments}
                    service={MixerService}
                />
            )}
            {showIssues && (
                <IssueModalSection
                    itemId={mixerId}
                    itemNumber={mixer?.truckNumber}
                    itemType="Mixer"
                    onChanged={onIssuesChanged}
                    onClose={onCloseIssues}
                    service={MixerService}
                />
            )}
            {showPlantModal && (
                <PlantDropdownModal
                    isOpen={showPlantModal}
                    onClose={onClosePlantModal}
                    plants={filteredPlants}
                    onSelect={onSelectPlant}
                />
            )}
            {showOperatorModal && (
                <OperatorSelectModal
                    isOpen={showOperatorModal}
                    onClose={onCloseOperatorModal}
                    onSelect={onOperatorAssign}
                    currentValue={assignedOperator}
                    assets={mixers}
                    assetLabel="mixer"
                    assignedPlant={assignedPlant}
                    readOnly={!canEditMixer}
                    operators={operatorModalOperators}
                    onRefresh={onFetchOperatorsForModal}
                />
            )}
            {showMissingFieldsModal && (
                <VerificationRequirementsModal
                    open={showMissingFieldsModal}
                    onClose={onCloseMissingFieldsModal}
                    missingFields={missingFields}
                    vin={editState.vin}
                    make={editState.make}
                    model={editState.model}
                    year={editState.year}
                    hours={editState.hours}
                    lastServiceDate={editState.lastServiceDate}
                    lastChipDate={editState.lastChipDate}
                    setVin={editState.setVin}
                    setMake={editState.setMake}
                    setModel={editState.setModel}
                    setYear={editState.setYear}
                    setHours={editState.setHours}
                    setLastServiceDate={editState.setLastServiceDate}
                    setLastChipDate={editState.setLastChipDate}
                    onNotesChanged={onIssuesChanged}
                    onSaveAndVerify={onSaveMissingFields}
                    isServiceOverdue={AssetStatsUtility.isServiceOverdue}
                    assignedOperator={assignedOperator}
                    itemType="Mixer"
                    itemId={mixer?.id}
                    service={MixerService}
                    status={editState.status}
                />
            )}
        </>
    )
}
