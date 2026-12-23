import React, { useCallback, useEffect, useMemo } from 'react'

import AssetAssignmentCard from '../../components/assets/AssetAssignmentCard'
import AssetRatingField from '../../components/assets/AssetRatingField'
import AssetVehicleInfoCard from '../../components/assets/AssetVehicleInfoCard'
import Notice from '../../components/layout/Notice'
import MixerDetailModals from '../../components/mixers/MixerDetailModals'
import MixerNotesCard from '../../components/mixers/MixerNotesCard'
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

/** Two cards side by side where the record is wide enough, stacked where it is not. */
const PAIR_CLASS = 'grid items-start gap-4 [@container_(min-width:680px)]:grid-cols-2'

/** One truck's record: a summary, its open issues and comments, then every field. It covers the
 *  page, or sits beside a list when `docked`.
 * @param {string} mixerId - ID of the mixer record to display.
 * @param {Function} onClose - Leaves the record; gets `true` when the truck was deleted.
 * @param {string} [statusChangedAt] - When the truck got its status; without it no days are shown.
 * @param {Function} [onChange] - Gets the truck's new values after a save, or its new note counts.
 * @param {Object} [leaveRef] - Filled with a function that saves what was changed and answers false
 *  when it could not. The record then also offers to discard the changes.
 */
function MixerDetailView({
    docked = false,
    fleetRef,
    leaveRef,
    mixerId,
    onChange,
    onClose,
    onExpand,
    onSendMessage,
    onUnsavedChange,
    statusChangedAt
}) {
    const data = useMixerDetailData(mixerId, fleetRef)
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

    const { handleSave } = actions
    const { hasUnsavedChanges } = editState
    useEffect(() => {
        if (!leaveRef) return undefined
        leaveRef.current = async () => !hasUnsavedChanges || handleSave()
        return () => {
            leaveRef.current = null
        }
    }, [handleSave, hasUnsavedChanges, leaveRef])
    useEffect(() => {
        onUnsavedChange?.(hasUnsavedChanges)
    }, [hasUnsavedChanges, onUnsavedChange])

    const { initialMixer, mixer, refreshNotes } = data
    useEffect(() => {
        if (mixer && mixer !== initialMixer) onChange?.(pickListValues(mixer))
    }, [initialMixer, mixer, onChange])

    const closeNotes = async (hide) => {
        hide(false)
        const { comments, issues } = await refreshNotes()
        if (comments && issues) {
            onChange?.({ commentsCount: comments.length, id: mixerId, openIssuesCount: issues.length })
        }
    }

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
                docked={docked}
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
                docked={docked}
                title="Mixer Not Found"
                onClose={onClose}
                notFound={true}
                notFoundMessage="Mixer Not Found"
                notFoundDescription="Could not find the requested mixer. It may have been deleted."
            />
        )
    }

    const savedOperator = data.mixer.assignedOperator
    const isVerified = Mixer.ensureInstance(data.mixer).isVerified()

    return (
        <DetailViewSection
            docked={docked}
            onExpand={onExpand}
            title={`Truck #${data.mixer.truckNumber || 'Not Assigned'}`}
            onClose={actions.handleBackClick}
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
                <>
                    <button type="button" className="btn-secondary" onClick={() => modals.setShowHistory(true)}>
                        <i className="fas fa-history" aria-hidden="true"></i>
                        <span>History</span>
                    </button>
                    {onSendMessage && (
                        <button type="button" className="btn-secondary" onClick={onSendMessage}>
                            <i className="fas fa-paper-plane" aria-hidden="true"></i>
                            <span>Send as Message</span>
                        </button>
                    )}
                </>
            }
            footerActions={
                canEditMixer && (
                    <>
                        {leaveRef && hasUnsavedChanges && (
                            <button type="button" className="btn-secondary" onClick={editState.discardChanges}>
                                Discard Changes
                            </button>
                        )}
                        <RecordFooterActions
                            canSave
                            canDelete={data.canDeleteMixer}
                            isSaving={actions.isSaving}
                            onDelete={() => modals.setShowDeleteConfirmation(true)}
                            onSave={actions.handleSave}
                        />
                    </>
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
                    onCloseComments={() => closeNotes(modals.setShowComments)}
                    onCloseHistory={() => modals.setShowHistory(false)}
                    onCloseIssues={() => closeNotes(modals.setShowIssues)}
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
            <div className="flex flex-col gap-4 [container-type:inline-size]">
                <MixerSummaryBand
                    canVerify={canEditMixer}
                    driverName={savedOperator ? actions.getOperatorName(savedOperator) : null}
                    isVerified={isVerified}
                    mixer={data.mixer}
                    onVerify={actions.handleVerifyMixer}
                    openIssueCount={data.issues?.length}
                    plantText={buildPlantDisplayText(data.plants, data.mixer.assignedPlant)}
                    statusChangedAt={
                        initialMixer?.status === data.mixer.status ? statusChangedAt : new Date().toISOString()
                    }
                />
                <div className={PAIR_CLASS}>
                    <MixerNotesCard
                        buttonLabel="Manage Issues"
                        emptyText="No open issues."
                        notes={data.issues}
                        onOpen={() => modals.setShowIssues(true)}
                        title="Open Issues"
                    />
                    <MixerNotesCard
                        buttonLabel="Manage Comments"
                        emptyText="No comments."
                        notes={data.comments}
                        onOpen={() => modals.setShowComments(true)}
                        title="Comments"
                    />
                </div>
                <div className={PAIR_CLASS}>
                    <div className="flex min-w-0 flex-col gap-4">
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
                    </div>
                    <div className="flex min-w-0 flex-col gap-4">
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
                        <MixerServiceInfoCard
                            canEditMixer={canEditMixer}
                            hours={editState.hours}
                            lastChipDate={editState.lastChipDate}
                            lastServiceDate={editState.lastServiceDate}
                            setHours={editState.setHours}
                            setLastChipDate={editState.setLastChipDate}
                            setLastServiceDate={editState.setLastServiceDate}
                        >
                            <AssetRatingField
                                canEdit={canEditMixer}
                                label="Cleanliness Rating"
                                onChange={editState.setCleanlinessRating}
                                value={editState.cleanlinessRating}
                            />
                        </MixerServiceInfoCard>
                    </div>
                </div>
                <DetailViewSection.Card title="Verification and Changes">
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
            </div>
        </DetailViewSection>
    )
}

/** The values a list of trucks shows, for the ones a save can change. */
function pickListValues(mixer) {
    const keys = [
        'assignedOperator',
        'assignedPlant',
        'cleanlinessRating',
        'hours',
        'id',
        'lastChipDate',
        'lastServiceDate',
        'make',
        'model',
        'shopStatus',
        'status',
        'truckNumber',
        'updatedAt',
        'updatedBy',
        'updatedLast',
        'vin',
        'year'
    ]
    return Object.fromEntries(keys.filter((key) => mixer[key] !== undefined).map((key) => [key, mixer[key]]))
}

function buildPlantDisplayText(plants, assignedPlant) {
    if (!assignedPlant) return 'Select Plant'
    const selected = plants.find((p) => (p.plantCode || p.plant_code) === assignedPlant)
    const code = selected?.plantCode || selected?.plant_code || assignedPlant
    const name = selected?.plantName || selected?.plant_name || ''
    return `(${code}) ${name}`
}

export default MixerDetailView
