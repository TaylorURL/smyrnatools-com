import React, { useCallback, useMemo } from 'react'

import AssetAssignmentCard from '../../components/assets/AssetAssignmentCard'
import AssetDetailHeaderActions from '../../components/assets/AssetDetailHeaderActions'
import AssetRatingField from '../../components/assets/AssetRatingField'
import AssetVehicleInfoCard from '../../components/assets/AssetVehicleInfoCard'
import Notice from '../../components/layout/Notice'
import MixerDetailModals from '../../components/mixers/MixerDetailModals'
import MixerServiceInfoCard from '../../components/mixers/MixerServiceInfoCard'
import MixerSummaryBand from '../../components/mixers/MixerSummaryBand'
import MixerTruckDetailsCard from '../../components/mixers/MixerTruckDetailsCard'
import RecordFooterActions from '../../components/sections/detail-view/RecordFooterActions'
import DetailViewSection from '../../components/sections/DetailViewSection'
import VerificationCardSection from '../../components/sections/VerificationCardSection'
import { MIXER_CLEANLINESS_MIN_FOR_ACTIVE } from '../../constants/mixers/MixerDetailConstants'
import useMixerDetailActions from '../../hooks/mixers/useMixerDetailActions'
import useMixerDetailData from '../../hooks/mixers/useMixerDetailData'
import useMixerDetailEditState from '../../hooks/mixers/useMixerDetailEditState'
import useMixerDetailModalsState from '../../hooks/mixers/useMixerDetailModalsState'
import useMixerOperatorsModal from '../../hooks/mixers/useMixerOperatorsModal'
import { Mixer } from '../../models/mixers/Mixer'
import { MixerService } from '../../services/mixers/MixerService'
import { buildMixerVerificationItems } from '../../utils/mixers/MixerVerificationUtility'

/**
 * @param {string} mixerId - ID of the mixer record to display.
 * @param {Function} onClose - Callback to return to the list view.
 * @param {string} [statusChangedAt] - When the status last changed, from the list the record was opened in.
 */
function MixerDetailView({ mixerId, onClose, statusChangedAt }) {
    const data = useMixerDetailData(mixerId)
    const editState = useMixerDetailEditState(data.initialMixer, data.isLoading)
    const modals = useMixerDetailModalsState()
    const operatorsState = useMixerOperatorsModal({ operators: data.operators, setOperators: data.setOperators })

    const [canEditMixer, setCanEditMixer] = React.useState(false)

    const actions = useMixerDetailActions({
        editState,
        mixer: data.mixer,
        mixerId,
        onClose,
        operatorsState,
        setMessage: modals.setMessage,
        setMissingFields: modals.setMissingFields,
        setMixer: data.setMixer,
        setShowDeleteConfirmation: modals.setShowDeleteConfirmation,
        setShowMissingFieldsModal: modals.setShowMissingFieldsModal,
        setShowOperatorModal: modals.setShowOperatorModal,
        setUpdatedByEmail: data.setUpdatedByEmail,
        showOperatorModal: modals.showOperatorModal
    })

    const isCleanlinessBlocking =
        editState.cleanlinessRating > 0 && editState.cleanlinessRating < MIXER_CLEANLINESS_MIN_FOR_ACTIVE

    const plantDisplayText = useMemo(
        () => buildPlantDisplayText(data.plants, editState.assignedPlant),
        [data.plants, editState.assignedPlant]
    )

    const verificationItems = useMemo(
        () => (data.mixer ? buildMixerVerificationItems(data.mixer, data.updatedByEmail) : []),
        [data.mixer, data.updatedByEmail]
    )

    const handleOpenOperatorModal = useCallback(async () => {
        if (!canEditMixer || isCleanlinessBlocking) return
        await operatorsState.fetchOperatorsForModal()
        modals.setShowOperatorModal(true)
    }, [canEditMixer, isCleanlinessBlocking, modals, operatorsState])

    const handleStatusChangeWithRefetch = useCallback(
        (newStatus) => actions.handleStatusChange(newStatus, () => MixerService.fetchMixerById(mixerId)),
        [actions, mixerId]
    )

    if (data.isLoading) {
        return (
            <DetailViewSection
                title="Mixer Details"
                onClose={onClose}
                isLoading={true}
                loadingMessage="Loading mixer details..."
            />
        )
    }
    if (!data.mixer) {
        return (
            <DetailViewSection
                title="Mixer Not Found"
                onClose={onClose}
                notFound={true}
                notFoundMessage="Mixer Not Found"
                notFoundDescription="Could not find the requested mixer. It may have been deleted."
            />
        )
    }

    const isVerified = Mixer.ensureInstance(data.mixer).isVerified()
    // A status saved since the record opened changed today.
    const statusSince = data.mixer.status === data.initialMixer.status ? statusChangedAt : new Date().toISOString()
    const driver = data.operators.find((operator) => operator.employeeId === data.mixer.assignedOperator)

    return (
        <DetailViewSection
            title={`Truck #${data.mixer.truckNumber || 'Not Assigned'}`}
            onClose={actions.handleBackClick}
            summary={
                <MixerSummaryBand
                    canVerify={canEditMixer && data.mixer.status !== 'Retired'}
                    driverName={driver?.name}
                    isVerified={isVerified}
                    mixer={{ ...data.mixer, statusChangedAt: statusSince }}
                    onOpenIssues={() => modals.setShowIssues(true)}
                    onVerify={actions.handleVerifyMixer}
                    openIssues={data.issues.filter((issue) => !issue.time_completed && !issue.timeCompleted).length}
                    plantText={
                        data.mixer.assignedPlant
                            ? buildPlantDisplayText(data.plants, data.mixer.assignedPlant)
                            : 'No Plant'
                    }
                />
            }
            isSaving={actions.isSaving}
            message={modals.message}
            itemAssignedPlant={data.mixer?.assignedPlant}
            onCanEditChange={setCanEditMixer}
            isLoading={false}
            showDeleteConfirmation={modals.showDeleteConfirmation}
            onDeleteConfirm={actions.handleDelete}
            onDeleteCancel={() => modals.setShowDeleteConfirmation(false)}
            deleteTitle="Confirm Delete"
            deleteMessage={`Are you sure you want to delete Truck #${data.mixer.truckNumber}? This action cannot be undone.`}
            currentRegion={data.currentRegion}
            assetType="mixer"
            onRegionTransfer={actions.handleRegionTransfer}
            headerActions={
                <AssetDetailHeaderActions
                    onOpenComments={() => modals.setShowComments(true)}
                    onOpenHistory={() => modals.setShowHistory(true)}
                    onOpenIssues={() => modals.setShowIssues(true)}
                />
            }
            footerActions={
                canEditMixer && (
                    <RecordFooterActions
                        canSave
                        canDelete={data.canDeleteMixer}
                        isSaving={actions.isSaving}
                        onDelete={() => modals.setShowDeleteConfirmation(true)}
                        onSave={actions.handleSave}
                    />
                )
            }
            modals={
                <MixerDetailModals
                    assignedOperator={editState.assignedOperator}
                    assignedPlant={editState.assignedPlant}
                    canEditMixer={canEditMixer}
                    editState={editState}
                    filteredPlants={data.filteredPlants}
                    mixer={data.mixer}
                    mixerId={mixerId}
                    mixers={data.mixers}
                    missingFields={modals.missingFields}
                    onCloseComments={() => modals.setShowComments(false)}
                    onCloseHistory={() => modals.setShowHistory(false)}
                    onCloseIssues={() => {
                        modals.setShowIssues(false)
                        data.refreshNotes()
                    }}
                    onCloseMissingFieldsModal={() => modals.setShowMissingFieldsModal(false)}
                    onClosePlantModal={() => modals.setShowPlantModal(false)}
                    onCloseOperatorModal={() => modals.setShowOperatorModal(false)}
                    onFetchOperatorsForModal={operatorsState.fetchOperatorsForModal}
                    onOperatorAssign={actions.handleOperatorAssign}
                    onSaveMissingFields={actions.handleSaveMissingFields}
                    onSelectPlant={editState.setAssignedPlant}
                    operatorModalOperators={operatorsState.operatorModalOperators}
                    showComments={modals.showComments}
                    showHistory={modals.showHistory}
                    showIssues={modals.showIssues}
                    showMissingFieldsModal={modals.showMissingFieldsModal}
                    showOperatorModal={modals.showOperatorModal}
                    showPlantModal={modals.showPlantModal}
                />
            }
        >
            <DetailViewSection.Section id="basic" title="Basic Information" icon="fas fa-truck">
                <MixerTruckDetailsCard
                    canEditMixer={canEditMixer}
                    isCleanlinessBlocking={isCleanlinessBlocking}
                    onStatusChange={handleStatusChangeWithRefetch}
                    onTruckNumberChange={editState.setTruckNumber}
                    setShopStatus={editState.setShopStatus}
                    shopStatus={editState.shopStatus}
                    status={editState.status}
                    truckNumber={editState.truckNumber}
                />
                <AssetAssignmentCard
                    assigneeText={
                        editState.assignedOperator
                            ? actions.getOperatorName(editState.assignedOperator)
                            : 'None (Click to select)'
                    }
                    canEdit={canEditMixer}
                    canUndo={Boolean(operatorsState.lastUnassignedOperatorId)}
                    isAssigned={Boolean(editState.assignedOperator)}
                    isPickerDisabled={!canEditMixer || isCleanlinessBlocking}
                    noun="Operator"
                    onOpenPicker={handleOpenOperatorModal}
                    onOpenPlantModal={() => modals.setShowPlantModal(true)}
                    onUnassign={actions.handleOperatorUnassign}
                    onUndo={actions.handleOperatorUndoUnassign}
                    plantDisplayText={plantDisplayText}
                >
                    {isCleanlinessBlocking && (
                        <Notice className="mt-2">Cleanliness must be 3+ stars to assign an operator</Notice>
                    )}
                </AssetAssignmentCard>
                <AssetVehicleInfoCard
                    canEdit={canEditMixer}
                    make={editState.make}
                    model={editState.model}
                    setMake={editState.setMake}
                    setModel={editState.setModel}
                    setVin={editState.setVin}
                    setYear={editState.setYear}
                    vin={editState.vin}
                    vinProps={{ placeholder: 'VIN (no I, O, Q)' }}
                    year={editState.year}
                />
            </DetailViewSection.Section>
            <DetailViewSection.Section id="maintenance" title="Maintenance" icon="fas fa-wrench">
                <MixerServiceInfoCard
                    canEditMixer={canEditMixer}
                    hours={editState.hours}
                    lastChipDate={editState.lastChipDate}
                    lastServiceDate={editState.lastServiceDate}
                    setHours={editState.setHours}
                    setLastChipDate={editState.setLastChipDate}
                    setLastServiceDate={editState.setLastServiceDate}
                />
                <DetailViewSection.Card>
                    <AssetRatingField
                        canEdit={canEditMixer}
                        label="Cleanliness Rating"
                        onChange={editState.setCleanlinessRating}
                        value={editState.cleanlinessRating}
                    />
                </DetailViewSection.Card>
            </DetailViewSection.Section>
            <DetailViewSection.Section id="verification" title="Verification" icon="fas fa-clipboard-check">
                <DetailViewSection.Card>
                    <VerificationCardSection
                        isVerified={isVerified}
                        verificationLabel={
                            !data.mixer.updatedLast || !data.mixer.updatedBy
                                ? 'Needs Verification'
                                : 'Verification Outdated'
                        }
                        verificationItems={verificationItems}
                        verificationDisabled
                        lastVerifiedDate={data.mixer.updatedLast}
                        lastChangedDate={data.mixer.updatedAt}
                        assetId={mixerId}
                        assetType="mixer"
                    />
                </DetailViewSection.Card>
            </DetailViewSection.Section>
        </DetailViewSection>
    )
}

function buildPlantDisplayText(plants, assignedPlant) {
    if (!assignedPlant) return 'Select Plant'
    const selected = plants.find((p) => (p.plantCode || p.plant_code) === assignedPlant)
    const code = selected?.plantCode || selected?.plant_code || assignedPlant
    const name = selected?.plantName || selected?.plant_name || ''
    return `(${code}) ${name}`
}

export default MixerDetailView
