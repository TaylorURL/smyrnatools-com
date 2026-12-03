import PlantDropdownModal from '../../components/plants/PlantDropdownModal'
import CommentModalSection from '../../components/sections/CommentModalSection'
import DetailViewSection from '../../components/sections/DetailViewSection'
import { usePreferences } from '../../context/preferences/PreferencesContext'
import { useOperatorDetail } from '../../hooks/operators/useOperatorDetail'
import { OperatorService } from '../../services/operators/OperatorService'
import OperatorAssignmentSection from './detail/OperatorAssignmentSection'
import OperatorBasicInfoSection from './detail/OperatorBasicInfoSection'
import OperatorTrainingSection from './detail/OperatorTrainingSection'
import OperatorHistoryView from './OperatorHistoryView'

/**
 * Detail and edit view for one operator, keyed on employee ID. All of its
 * state and every call it makes live in `useOperatorDetail`; what is left here
 * is the layout and the modals.
 */
function OperatorDetailView({ operatorId, onClose, allowedPlantCodes }) {
    const { preferences: _preferences } = usePreferences()
    const {
        _showDeleteConfirmation,
        assignedTrainer,
        automaticRestriction,
        canDeleteOperator,
        canEditOperator,
        currentRegion,
        filteredPlants,
        handleBackClick,
        handleDelete,
        handleRegionTransfer,
        handleSave,
        hasTrainingPermission,
        isLoading,
        isSaving,
        isTrainer,
        message,
        name,
        operator,
        pendingStartDate,
        phone,
        plantDisplayText,
        position,
        rating,
        setAssignedPlant,
        setAssignedTrainer,
        setAutomaticRestriction,
        setCanEditOperator,
        setIsTrainer,
        setName,
        setPendingStartDate,
        setPhone,
        setPosition,
        setRating,
        setShowComments,
        setShowDeleteConfirmation,
        setShowHistory,
        setShowPlantModal,
        setSmyrnaId,
        setStatus,
        showComments,
        showHistory,
        showPlantModal,
        smyrnaId,
        status,
        trainers
    } = useOperatorDetail({ allowedPlantCodes, onClose, operatorId })

    return (
        <DetailViewSection
            title={operator && operator.name ? operator.name : 'Operator Details'}
            onClose={onClose}
            onBack={handleBackClick}
            headerActions={
                <>
                    <button type="button" className="global-button-secondary" onClick={() => setShowComments(true)}>
                        <i className="fas fa-comments"></i>
                        <span>Comments</span>
                    </button>
                    <button type="button" className="global-button-secondary" onClick={() => setShowHistory(true)}>
                        <i className="fas fa-history"></i>
                        <span>History</span>
                    </button>
                </>
            }
            isSaving={isSaving}
            message={message}
            itemAssignedPlant={operator?.plant_code}
            onCanEditChange={setCanEditOperator}
            isLoading={isLoading}
            loadingMessage="Loading operator details..."
            notFound={!operator && !isLoading}
            currentRegion={currentRegion}
            assetType="operator"
            onRegionTransfer={handleRegionTransfer}
            notFoundMessage="Operator Not Found"
            notFoundDescription="Could not find the requested operator."
            footerActions={
                <>
                    {canEditOperator ? (
                        <>
                            <button
                                type="button"
                                className="global-button-primary flex-1 justify-center"
                                onClick={handleSave}
                                disabled={isSaving || !canEditOperator}
                            >
                                <i className="fas fa-save"></i>
                                <span>{isSaving ? 'Saving...' : 'Save'}</span>
                            </button>
                            {canDeleteOperator && (
                                <button
                                    type="button"
                                    className="global-button-danger flex-1 justify-center"
                                    onClick={() => setShowDeleteConfirmation(true)}
                                    disabled={isSaving || !canEditOperator}
                                >
                                    <i className="fas fa-trash-alt"></i>
                                    <span>Delete</span>
                                </button>
                            )}
                        </>
                    ) : (
                        <div className="flex items-center gap-1.5 text-text-secondary text-[12px] font-medium">
                            <i className="fas fa-lock text-[11px]"></i>
                            <span>View-Only Mode</span>
                        </div>
                    )}
                </>
            }
            showDeleteConfirmation={_showDeleteConfirmation}
            onDeleteConfirm={handleDelete}
            onDeleteCancel={() => setShowDeleteConfirmation(false)}
            deleteTitle="Confirm Delete"
            deleteMessage={`Are you sure you want to delete ${operator && operator.name}? This action cannot be undone.`}
            modals={
                <>
                    {showPlantModal && (
                        <PlantDropdownModal
                            isOpen={showPlantModal}
                            onClose={() => setShowPlantModal(false)}
                            plants={filteredPlants}
                            onSelect={setAssignedPlant}
                        />
                    )}
                    {showHistory && <OperatorHistoryView operator={operator} onClose={() => setShowHistory(false)} />}
                    {showComments && operator && (
                        <CommentModalSection
                            itemId={operatorId}
                            itemNumber={operator.name}
                            itemType="Operator"
                            onClose={() => setShowComments(false)}
                            service={OperatorService}
                        />
                    )}
                </>
            }
        >
            <OperatorBasicInfoSection
                automaticRestriction={automaticRestriction}
                canEditOperator={canEditOperator}
                name={name}
                phone={phone}
                rating={rating}
                setAutomaticRestriction={setAutomaticRestriction}
                setName={setName}
                setPhone={setPhone}
                setRating={setRating}
                setSmyrnaId={setSmyrnaId}
                smyrnaId={smyrnaId}
            />
            <OperatorAssignmentSection
                canEditOperator={canEditOperator}
                hasTrainingPermission={hasTrainingPermission}
                pendingStartDate={pendingStartDate}
                plantDisplayText={plantDisplayText}
                position={position}
                setAssignedTrainer={setAssignedTrainer}
                setPendingStartDate={setPendingStartDate}
                setPosition={setPosition}
                setShowPlantModal={setShowPlantModal}
                setStatus={setStatus}
                status={status}
            />
            {hasTrainingPermission && (
                <OperatorTrainingSection
                    assignedTrainer={assignedTrainer}
                    canEditOperator={canEditOperator}
                    isTrainer={isTrainer}
                    setAssignedTrainer={setAssignedTrainer}
                    setIsTrainer={setIsTrainer}
                    status={status}
                    trainers={trainers}
                />
            )}
        </DetailViewSection>
    )
}

export default OperatorDetailView
