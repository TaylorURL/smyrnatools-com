import React, { useEffect, useState } from 'react'

import AssetAssignmentCard from '../../components/assets/AssetAssignmentCard'
import AssetDetailHeaderActions from '../../components/assets/AssetDetailHeaderActions'
import AssetRatingField from '../../components/assets/AssetRatingField'
import RecordFooterActions from '../../components/sections/detail-view/RecordFooterActions'
import DetailViewSection from '../../components/sections/DetailViewSection'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import useLeaveRecord from '../../hooks/records/useLeaveRecord'
import { useBeforeUnloadGuard } from '../../hooks/trailers/useBeforeUnloadGuard'
import { useCanDeleteTrailer } from '../../hooks/trailers/useCanDeleteTrailer'
import { useCurrentRegionForTrailer } from '../../hooks/trailers/useCurrentRegionForTrailer'
import { useTrailerCommentsAndIssues } from '../../hooks/trailers/useTrailerCommentsAndIssues'
import { useTrailerFilteredPlants } from '../../hooks/trailers/useTrailerFilteredPlants'
import { useTrailerRegionPlantCodes } from '../../hooks/trailers/useTrailerRegionPlantCodes'
import { PlantService } from '../../services/plants/PlantService'
import { TractorService } from '../../services/tractors/TractorService'
import { loadInitialTrailerDetailData } from '../../services/trailers/TrailerDetailService'
import { TrailerService } from '../../services/trailers/TrailerService'
import { UserService } from '../../services/users/UserService'
import { announceRecordSaved, refuseEmptyNumber } from '../../utils/records/RecordSaveUtility'
import { getTractorName } from '../../utils/trailers/TrailerDetailUtility'
import { applyTrailerToFormState, saveTrailerWithOverrides } from '../../utils/trailers/TrailerStateUtility'
import TrailerBasicInfoCard from './detail/TrailerBasicInfoCard'
import TrailerDetailModals from './detail/TrailerDetailModals'

/** View and edit one trailer. Given the trailer, it shows it at once; given only an ID, it loads. */
function TrailerDetailView({ trailer: initialTrailer, trailerId, onClose }) {
    const { preferences } = usePreferences()
    const [trailer, setTrailer] = useState(initialTrailer || null)
    const [tractors, setTractors] = useState([])
    const [plants, setPlants] = useState([])
    const [trailers, setTrailers] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [showHistory, setShowHistory] = useState(false)
    const [showComments, setShowComments] = useState(false)
    const [showIssues, setShowIssues] = useState(false)
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
    const [, setUpdatedByEmail] = useState(null)
    const [message, setMessage] = useState('')
    const [showTractorModal, setShowTractorModal] = useState(false)
    const [canEditTrailer, setCanEditTrailer] = useState(false)
    const [originalValues, setOriginalValues] = useState({})
    const [trailerNumber, setTrailerNumber] = useState('')
    const [assignedPlant, setAssignedPlant] = useState('')
    const [trailerType, setTrailerType] = useState('')
    const [assignedTractor, setAssignedTractor] = useState(null)
    const [cleanlinessRating, setCleanlinessRating] = useState(0)
    const [tractorModalTractors, setTractorModalTractors] = useState([])
    const [lastUnassignedTractorId, setLastUnassignedTractorId] = useState(null)
    const [showPlantModal, setShowPlantModal] = useState(false)
    const [status, setStatus] = useState(trailer?.status || '')

    const regionPlantCodes = useTrailerRegionPlantCodes(preferences.selectedRegion?.code)
    const filteredPlants = useTrailerFilteredPlants(plants, regionPlantCodes)
    const canDeleteTrailer = useCanDeleteTrailer()
    const currentRegion = useCurrentRegionForTrailer(trailer?.assignedPlant)
    useTrailerCommentsAndIssues(trailer, trailerId)
    useBeforeUnloadGuard(hasUnsavedChanges)

    const formStateSetters = {
        setAssignedPlant,
        setAssignedTractor,
        setCleanlinessRating,
        setOriginalValues,
        setStatus,
        setTrailer,
        setTrailerNumber,
        setTrailerType
    }

    useEffect(() => {
        async function fetchData() {
            setIsLoading(true)
            try {
                const { allTrailers, plantsData, tractorsData, trailerData } = await loadInitialTrailerDetailData(
                    initialTrailer,
                    trailerId
                )
                setTrailer(trailerData)
                setTractors(tractorsData)
                setPlants(plantsData)
                setTrailers(allTrailers)
                setTrailerNumber(trailerData?.trailerNumber || '')
                setAssignedPlant(trailerData?.assignedPlant || '')
                setTrailerType(trailerData?.trailerType || '')
                setAssignedTractor(trailerData?.assignedTractor || '')
                setCleanlinessRating(trailerData?.cleanlinessRating || 0)
                setStatus(trailerData?.status || '')
                setOriginalValues({
                    assignedPlant: trailerData?.assignedPlant || '',
                    assignedTractor: trailerData?.assignedTractor || '',
                    cleanlinessRating: trailerData?.cleanlinessRating || 0,
                    status: trailerData?.status || '',
                    trailerNumber: trailerData?.trailerNumber || '',
                    trailerType: trailerData?.trailerType || ''
                })
                document.documentElement.style.setProperty('--rating-value', trailerData?.cleanlinessRating || 0)
                if (trailerData?.updatedBy) {
                    try {
                        const userName = await UserService.getUserDisplayName(trailerData.updatedBy)
                        setUpdatedByEmail(userName)
                    } catch {
                        setUpdatedByEmail('Unknown User')
                    }
                }
            } catch (error) {
                setTrailer(null)
            } finally {
                setIsLoading(false)
                setHasUnsavedChanges(false)
            }
        }
        fetchData()
    }, [trailerId, initialTrailer])

    const selectedPlantObj = plants.find((p) => (p.plantCode || p.plant_code) === assignedPlant)
    const plantDisplayText = assignedPlant
        ? `(${selectedPlantObj?.plantCode || selectedPlantObj?.plant_code || assignedPlant}) ${selectedPlantObj?.plantName || selectedPlantObj?.plant_name || ''}`
        : 'Select Plant'

    useEffect(() => {
        if (!originalValues.trailerNumber || isLoading) return
        const hasChanges =
            trailerNumber !== originalValues.trailerNumber ||
            assignedPlant !== originalValues.assignedPlant ||
            trailerType !== originalValues.trailerType ||
            assignedTractor !== originalValues.assignedTractor ||
            cleanlinessRating !== originalValues.cleanlinessRating ||
            status !== originalValues.status
        setHasUnsavedChanges(hasChanges)
    }, [
        trailerNumber,
        assignedPlant,
        trailerType,
        assignedTractor,
        cleanlinessRating,
        status,
        originalValues,
        isLoading,
        lastUnassignedTractorId
    ])

    async function handleRegionTransfer(newRegionCode, newPlantCode) {
        if (!trailer?.id || !newRegionCode || !newPlantCode) {
            throw new Error('Invalid trailer, region, or plant')
        }
        const newRegion = await PlantService.fetchRegionByCode(newRegionCode)
        if (!newRegion) {
            throw new Error('Target region not found')
        }
        setIsSaving(true)
        setMessage('')
        try {
            const userObj = await UserService.getCurrentUser()
            const userId = typeof userObj === 'object' && userObj !== null ? userObj.id : userObj
            const updatedTrailer = { ...trailer, assignedPlant: newPlantCode }
            const result = await TrailerService.updateTrailer(trailer.id, updatedTrailer, userId, trailer)
            setTrailer(result)
            setAssignedPlant(newPlantCode)
            setOriginalValues({ ...originalValues, assignedPlant: newPlantCode })
            setHasUnsavedChanges(false)
            setMessage(`Successfully transferred to ${newRegion.regionName}`)
            setTimeout(() => setMessage(''), 3000)
        } catch (error) {
            console.error('Region transfer failed:', error)
            throw error
        } finally {
            setIsSaving(false)
        }
    }

    /** Resolves to true once the trailer is saved. */
    async function handleSave(overrideValues = {}) {
        return saveTrailerWithOverrides({
            current: {
                assignedPlant,
                assignedTractor,
                cleanlinessRating,
                originalStatus: originalValues.status,
                status,
                trailerNumber,
                trailerType
            },
            deps: { setHasUnsavedChanges, setIsSaving, setMessage },
            overrideValues,
            setters: formStateSetters,
            trailer
        })
    }

    async function handleDelete() {
        if (!trailer) return
        if (!showDeleteConfirmation) return setShowDeleteConfirmation(true)
        try {
            await TrailerService.deleteTrailer(trailer.id)
            alert('Trailer deleted successfully')
            onClose()
        } catch (error) {
            alert('Error deleting trailer')
        } finally {
            setShowDeleteConfirmation(false)
        }
    }

    async function handleSaveClick() {
        const refusal = refuseEmptyNumber(trailerNumber, 'Trailer Number')
        if (!refusal) return handleSave()
        setMessage(refusal)
        setTimeout(() => setMessage(''), 5000)
        return false
    }

    /** Saves any changes on the way out. False means the save was refused or failed, so stay. */
    async function saveBeforeLeaving() {
        if (!hasUnsavedChanges) return true
        if (!(await handleSaveClick())) return false
        announceRecordSaved(`Trailer ${trailerNumber}`)
        return true
    }
    useLeaveRecord(saveBeforeLeaving)

    async function handleBackClick() {
        if (await saveBeforeLeaving()) onClose()
    }

    async function fetchTractorsForModal() {
        try {
            let dbTractors = await TractorService.fetchTractors()
            if (lastUnassignedTractorId) {
                const unassignedTractor = dbTractors.find((t) => t.id === lastUnassignedTractorId)
                if (unassignedTractor) {
                    dbTractors = [...dbTractors, unassignedTractor]
                }
            }
            setTractorModalTractors(dbTractors)
        } catch (error) {
            console.error('Error fetching tractors for modal:', error)
        }
    }

    async function refreshTractors() {
        const updatedTractors = await TractorService.fetchTractors()
        setTractors(updatedTractors)
    }

    async function handleTractorSelect(tractorId) {
        const newTractor = tractorId === '0' ? '' : tractorId
        setShowTractorModal(false)
        if (newTractor === assignedTractor) return
        try {
            const currentTrailerId = trailerId || trailer?.id
            await handleSave({ assignedTractor: newTractor })
            setAssignedTractor(newTractor)
            setLastUnassignedTractorId(null)
            await refreshTractors()
            const updatedTrailer = await TrailerService.fetchTrailerById(currentTrailerId)
            applyTrailerToFormState(updatedTrailer, formStateSetters)
            setHasUnsavedChanges(false)
            setMessage('Tractor assigned')
            setTimeout(() => setMessage(''), 3000)
        } catch (error) {
            setMessage('Error assigning tractor. Please try again.')
            setTimeout(() => setMessage(''), 3000)
        }
    }

    async function handleUnassignTractor() {
        try {
            const prevTractor = assignedTractor
            const currentTrailerId = trailerId || trailer?.id
            await handleSave({ assignedTractor: null, prevAssignedTractor: prevTractor, status: 'Spare' })
            const updatedTrailer = await TrailerService.fetchTrailerById(currentTrailerId)
            applyTrailerToFormState(updatedTrailer, formStateSetters)
            setAssignedTractor(null)
            setStatus('Spare')
            setLastUnassignedTractorId(prevTractor)
            await refreshTractors()
            await fetchTractorsForModal()
            setMessage('Tractor unassigned and status set to Spare')
            setTimeout(() => setMessage(''), 3000)
            if (showTractorModal) {
                setShowTractorModal(false)
                setTimeout(() => setShowTractorModal(true), 0)
            }
            setHasUnsavedChanges(false)
            setTimeout(() => setHasUnsavedChanges(false), 0)
        } catch {
            setMessage('Error unassigning tractor. Please try again.')
            setTimeout(() => setMessage(''), 3000)
        }
    }

    async function handleUndoUnassign() {
        try {
            const currentTrailerId = trailerId || trailer?.id
            await handleSave({ assignedTractor: lastUnassignedTractorId, status: 'Active' })
            setAssignedTractor(lastUnassignedTractorId)
            setStatus('Active')
            setLastUnassignedTractorId(null)
            await refreshTractors()
            await fetchTractorsForModal()
            const updatedTrailer = await TrailerService.fetchTrailerById(currentTrailerId)
            applyTrailerToFormState(updatedTrailer, formStateSetters)
            setHasUnsavedChanges(false)
            setMessage('Tractor re-assigned and status set to Active')
            setTimeout(() => setMessage(''), 3000)
        } catch (error) {
            setMessage('Error undoing unassign. Please try again.')
            setTimeout(() => setMessage(''), 3000)
        }
    }

    async function handleOpenTractorModal() {
        if (!canEditTrailer) return
        await fetchTractorsForModal()
        setShowTractorModal(true)
    }

    if (isLoading) {
        return (
            <DetailViewSection
                title="Trailer Details"
                onClose={onClose}
                isLoading={true}
                loadingMessage="Loading trailer details..."
            />
        )
    }
    if (!trailer) {
        return (
            <DetailViewSection
                title="Trailer Not Found"
                onClose={onClose}
                notFound={true}
                notFoundMessage="Trailer Not Found"
                notFoundDescription="Could not find the requested trailer. It may have been deleted."
            />
        )
    }
    return (
        <>
            <TrailerDetailModals
                trailer={trailer}
                trailerId={trailerId}
                showComments={showComments}
                onCloseComments={() => setShowComments(false)}
                showIssues={showIssues}
                onCloseIssues={() => setShowIssues(false)}
                showPlantModal={showPlantModal}
                onClosePlantModal={() => setShowPlantModal(false)}
                filteredPlants={filteredPlants}
                onSelectPlant={setAssignedPlant}
                showTractorModal={showTractorModal}
                onCloseTractorModal={() => setShowTractorModal(false)}
                onSelectTractor={handleTractorSelect}
                assignedTractor={assignedTractor}
                assignedPlant={assignedPlant}
                trailers={trailers}
                canEditTrailer={canEditTrailer}
                tractorModalTractors={tractorModalTractors}
                onRefreshTractorModal={fetchTractorsForModal}
                showHistory={showHistory}
                onCloseHistory={() => setShowHistory(false)}
            />
            <DetailViewSection
                title={`Trailer #${trailer.trailerNumber || 'Not Assigned'}`}
                onClose={handleBackClick}
                isSaving={isSaving}
                message={message}
                itemAssignedPlant={trailer?.assignedPlant}
                onCanEditChange={setCanEditTrailer}
                isLoading={false}
                showDeleteConfirmation={showDeleteConfirmation}
                onDeleteConfirm={handleDelete}
                onDeleteCancel={() => setShowDeleteConfirmation(false)}
                deleteTitle="Confirm Delete"
                deleteMessage={`Are you sure you want to delete Trailer #${trailer.trailerNumber}? This action cannot be undone.`}
                currentRegion={currentRegion}
                assetType="trailer"
                onRegionTransfer={handleRegionTransfer}
                headerActions={
                    <AssetDetailHeaderActions
                        onOpenComments={() => setShowComments(true)}
                        onOpenHistory={() => setShowHistory(true)}
                        onOpenIssues={() => setShowIssues(true)}
                    />
                }
                footerActions={
                    canEditTrailer && (
                        <RecordFooterActions
                            canSave
                            canDelete={canDeleteTrailer}
                            isSaving={isSaving}
                            onDelete={() => setShowDeleteConfirmation(true)}
                            onSave={handleSaveClick}
                        />
                    )
                }
            >
                <DetailViewSection.Section id="basic" title="Basic Information" icon="fas fa-truck-loading">
                    <TrailerBasicInfoCard
                        trailerNumber={trailerNumber}
                        onTrailerNumberChange={setTrailerNumber}
                        trailerType={trailerType}
                        onTrailerTypeChange={setTrailerType}
                        canEditTrailer={canEditTrailer}
                        status={status}
                        onStatusChange={setStatus}
                        assignedTractor={assignedTractor}
                    />
                    <AssetAssignmentCard
                        assigneeText={
                            assignedTractor ? getTractorName(assignedTractor, tractors) : 'None (Click to select)'
                        }
                        canEdit={canEditTrailer}
                        canUndo={Boolean(lastUnassignedTractorId)}
                        isAssigned={Boolean(assignedTractor)}
                        noun="Tractor"
                        onOpenPicker={handleOpenTractorModal}
                        onOpenPlantModal={() => setShowPlantModal(true)}
                        onUnassign={handleUnassignTractor}
                        onUndo={handleUndoUnassign}
                        plantDisplayText={plantDisplayText}
                    />
                </DetailViewSection.Section>
                <DetailViewSection.Section id="maintenance" title="Maintenance" icon="fas fa-wrench" keepHalfWidth>
                    <DetailViewSection.Card title="Cleanliness Rating">
                        <AssetRatingField
                            canEdit={canEditTrailer}
                            label="Cleanliness Rating"
                            onChange={setCleanlinessRating}
                            value={cleanlinessRating}
                        />
                    </DetailViewSection.Card>
                </DetailViewSection.Section>
            </DetailViewSection>
        </>
    )
}
export default TrailerDetailView
