import React, { useEffect, useMemo, useState } from 'react'

import AssetDetailHeaderActions from '../../components/assets/AssetDetailHeaderActions'
import AssetVehicleInfoCard from '../../components/assets/AssetVehicleInfoCard'
import PlantDropdownModal from '../../components/plants/PlantDropdownModal'
import CommentModalSection from '../../components/sections/CommentModalSection'
import RecordFooterActions from '../../components/sections/detail-view/RecordFooterActions'
import DetailViewSection from '../../components/sections/DetailViewSection'
import HistoryViewSection from '../../components/sections/HistoryViewSection'
import IssueModalSection from '../../components/sections/IssueModalSection'
import { DETAIL_SELECT_CLS, detailFieldButtonCls } from '../../constants/sections/DetailFormConstants'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import useLeaveRecord from '../../hooks/records/useLeaveRecord'
import { PickupTruckService } from '../../services/pickup-trucks/PickupTruckService'
import { PlantService } from '../../services/plants/PlantService'
import { UserService } from '../../services/users/UserService'
import { announceRecordSaved } from '../../utils/records/RecordSaveUtility'

function PickupTrucksDetailView({ pickupId, onClose, onSaved }) {
    const { preferences } = usePreferences()
    const [pickup, setPickup] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState('')
    const [vin, setVin] = useState('')
    const [make, setMake] = useState('')
    const [model, setModel] = useState('')
    const [year, setYear] = useState('')
    const [assigned, setAssigned] = useState('')
    const [assignedPlant, setAssignedPlant] = useState('')
    const [status, setStatus] = useState('')
    const [mileage, setMileage] = useState('')
    const [comments, setComments] = useState('')
    const [plants, setPlants] = useState([])
    const [regionPlantCodes, setRegionPlantCodes] = useState(new Set())
    const [originalValues, setOriginalValues] = useState(null)
    const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
    const [showPlantModal, setShowPlantModal] = useState(false)
    const [currentRegion, setCurrentRegion] = useState(null)
    const [canEditPickup, setCanEditPickup] = useState(false)
    const [canDeletePickup, setCanDeletePickup] = useState(false)
    const [showHistory, setShowHistory] = useState(false)
    const [showComments, setShowComments] = useState(false)
    const [showIssues, setShowIssues] = useState(false)
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
    useEffect(() => {
        async function fetchData() {
            setIsLoading(true)
            try {
                const data = await PickupTruckService.getById(pickupId)
                setPickup(data)
                setVin(data?.vin || '')
                setMake(data?.make || '')
                setModel(data?.model || '')
                setYear(data?.year || '')
                setAssigned(data?.assigned || '')
                setAssignedPlant(data?.assignedPlant || '')
                setStatus(data?.status || '')
                setMileage(data?.mileage ?? '')
                setComments(data?.comments || '')
                setOriginalValues({
                    assigned: data?.assigned || '',
                    assignedPlant: data?.assignedPlant || '',
                    comments: data?.comments || '',
                    make: data?.make || '',
                    mileage: data?.mileage ?? '',
                    model: data?.model || '',
                    status: data?.status || '',
                    vin: data?.vin || '',
                    year: data?.year || ''
                })
            } catch (e) {
                console.error('Failed to fetch pickup truck details:', e)
                setPickup(null)
            } finally {
                setIsLoading(false)
            }
        }
        fetchData()
    }, [pickupId])
    useEffect(() => {
        async function loadPlants() {
            try {
                const data = await PlantService.fetchPlants()
                setPlants(Array.isArray(data) ? data : [])
            } catch (e) {
                console.error('Failed to fetch plants for pickup detail view:', e)
                setPlants([])
            }
        }
        loadPlants()
    }, [])
    useEffect(() => {
        let cancelled = false
        async function loadAllowedPlants() {
            let regionCode = preferences.selectedRegion?.code || ''
            try {
                if (!regionCode) {
                    const user = await UserService.getCurrentUser()
                    const uid = user?.id || ''
                    if (uid) {
                        const profilePlant = await UserService.getUserPlant(uid)
                        const plantCode =
                            typeof profilePlant === 'string'
                                ? profilePlant
                                : profilePlant?.plant_code || profilePlant?.plantCode || ''
                        if (plantCode) {
                            const regions = await PlantService.fetchRegionsByPlantCode(plantCode)
                            const r = Array.isArray(regions) && regions.length ? regions[0] : null
                            regionCode = r ? r.regionCode || r.region_code || '' : ''
                        }
                    }
                }
                if (!regionCode) {
                    if (!cancelled) setRegionPlantCodes(new Set())
                    return
                }
                const regionPlants = await PlantService.fetchRegionPlants(regionCode)
                if (cancelled) return
                const codes = new Set(
                    regionPlants
                        .map((p) =>
                            String(p.plantCode || p.plant_code || '')
                                .trim()
                                .toUpperCase()
                        )
                        .filter(Boolean)
                )
                setRegionPlantCodes(codes)
            } catch (e) {
                console.error('Failed to load allowed plant codes for pickup detail view:', e)
                if (!cancelled) setRegionPlantCodes(new Set())
            }
        }
        loadAllowedPlants()
        return () => {
            cancelled = true
        }
    }, [preferences.selectedRegion?.code])
    const filteredPlants = useMemo(() => {
        if (!regionPlantCodes || regionPlantCodes.size === 0) return []
        return plants.filter((p) =>
            regionPlantCodes.has(
                String(p.plantCode || p.plant_code || '')
                    .trim()
                    .toUpperCase()
            )
        )
    }, [plants, regionPlantCodes])
    const selectedPlantObj = plants.find((p) => (p.plantCode || p.plant_code) === assignedPlant)
    const plantDisplayText = assignedPlant
        ? `(${selectedPlantObj?.plantCode || selectedPlantObj?.plant_code || assignedPlant}) ${selectedPlantObj?.plantName || selectedPlantObj?.plant_name || ''}`
        : 'Select Plant'
    useEffect(() => {
        if (!originalValues) return
        const changed =
            (vin || '') !== (originalValues.vin || '') ||
            (make || '') !== (originalValues.make || '') ||
            (model || '') !== (originalValues.model || '') ||
            (year || '') !== (originalValues.year || '') ||
            (assigned || '') !== (originalValues.assigned || '') ||
            (assignedPlant || '') !== (originalValues.assignedPlant || '') ||
            (status || '') !== (originalValues.status || '') ||
            String(mileage ?? '') !== String(originalValues.mileage ?? '') ||
            (comments || '') !== (originalValues.comments || '')
        setHasUnsavedChanges(changed)
    }, [vin, make, model, year, assigned, assignedPlant, status, mileage, comments, originalValues])
    useEffect(() => {
        if (pickup?.assignedPlant) {
            PlantService.fetchRegionsByPlantCode(pickup.assignedPlant)
                .then((regions) => {
                    if (regions && regions.length > 0) {
                        setCurrentRegion(regions[0].regionCode)
                    } else {
                        setCurrentRegion(null)
                    }
                })
                .catch(() => setCurrentRegion(null))
        }
    }, [pickup?.assignedPlant])
    /** A transfer only changes the plant. The region comes from the plant on the next load. */
    async function handleRegionTransfer(newRegionCode, newPlantCode) {
        if (!pickup?.id || !newRegionCode || !newPlantCode) {
            throw new Error('Invalid pickup truck, region, or plant')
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
            const updatedPickup = {
                ...pickup,
                assignedPlant: newPlantCode
            }
            const result = await PickupTruckService.update(pickup.id, updatedPickup, userId)
            setPickup(result)
            setAssignedPlant(newPlantCode)
            setOriginalValues({
                ...originalValues,
                assignedPlant: newPlantCode
            })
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
    async function handleSave() {
        if (!pickup?.id) return null
        setIsSaving(true)
        try {
            const payload = {
                assigned: assigned || null,
                assignedPlant: assignedPlant || null,
                comments: comments || null,
                make: make || null,
                mileage: mileage === '' ? null : Number(mileage),
                model: model || null,
                status: status || null,
                vin: vin || null,
                year: year || null
            }
            const updated = await PickupTruckService.update(pickup.id, payload)
            setPickup(updated)
            setMessage('Changes saved')
            setTimeout(() => setMessage(''), 3000)
            setOriginalValues({
                assigned: updated?.assigned || '',
                assignedPlant: updated?.assignedPlant || '',
                comments: updated?.comments || '',
                make: updated?.make || '',
                mileage: updated?.mileage ?? '',
                model: updated?.model || '',
                status: updated?.status || '',
                vin: updated?.vin || '',
                year: updated?.year || ''
            })
            setHasUnsavedChanges(false)
            return updated
        } catch (e) {
            let errorMessage = 'Error saving changes'
            if (e?.message && typeof e.message === 'string') {
                if (e.message.includes('duplicate key') && e.message.includes('pickup_trucks_truck_number_key')) {
                    errorMessage = `This truck number already exists. Please use a different truck number.`
                } else {
                    errorMessage = e.message
                }
            }
            setMessage(errorMessage)
            setTimeout(() => setMessage(''), 4000)
            return null
        } finally {
            setIsSaving(false)
        }
    }
    /** Runs from the shell's confirm dialog, as on the other asset types: the
     *  Delete button only opens the dialog, and the user is told either way. */
    async function handleDelete() {
        if (!pickup?.id) return
        if (!showDeleteConfirmation) return setShowDeleteConfirmation(true)
        try {
            await PickupTruckService.remove(pickup.id)
            alert('Pickup truck deleted successfully')
            onClose?.()
        } catch (e) {
            console.error('Failed to delete pickup truck:', e)
            alert('Error deleting pickup truck')
        } finally {
            setShowDeleteConfirmation(false)
        }
    }
    /** Saves any changes on the way out and gives the record as it now is, or null when the save
     *  failed, so stay. */
    async function saveBeforeLeaving() {
        if (!hasUnsavedChanges) return pickup
        const updated = await handleSave()
        if (updated) announceRecordSaved(`Pickup ${updated.assigned || updated.vin || ''}`.trim())
        return updated
    }
    useLeaveRecord(async () => !pickup || Boolean(await saveBeforeLeaving()))
    async function handleBackClick() {
        const isChanged = hasUnsavedChanges
        const saved = await saveBeforeLeaving()
        if (isChanged && !saved) return
        if (typeof onSaved === 'function') onSaved(isChanged ? saved : undefined)
        else onClose?.()
    }
    useEffect(() => {
        const checkDeletePermission = async () => {
            try {
                const currentUser = await UserService.getCurrentUser()
                const userId = currentUser?.id || currentUser
                if (userId) {
                    const hasPermission = await UserService.hasPermission(userId, 'detailview.delete')
                    setCanDeletePickup(hasPermission)
                } else {
                    setCanDeletePickup(false)
                }
            } catch (e) {
                console.error('Failed to check delete permission:', e)
                setCanDeletePickup(false)
            }
        }
        checkDeletePermission()
    }, [])
    if (isLoading) {
        return (
            <DetailViewSection
                title="Pickup Details"
                onClose={onClose}
                isLoading={true}
                loadingMessage="Loading pickup details..."
            />
        )
    }
    if (!pickup) {
        return (
            <DetailViewSection
                title="Pickup Not Found"
                onClose={onClose}
                onBack={handleBackClick}
                notFound={true}
                notFoundMessage="Pickup Not Found"
                notFoundDescription="Could not find the requested pickup."
            />
        )
    }
    const pickupLabel = pickup.assigned || pickup.vin
    return (
        <>
            <DetailViewSection
                title={`Pickup ${assigned ? `- ${assigned}` : ''}`}
                onClose={onClose}
                onBack={handleBackClick}
                isSaving={isSaving}
                message={message}
                itemAssignedPlant={pickup?.assignedPlant}
                onCanEditChange={setCanEditPickup}
                isLoading={false}
                showDeleteConfirmation={showDeleteConfirmation}
                onDeleteConfirm={handleDelete}
                onDeleteCancel={() => setShowDeleteConfirmation(false)}
                deleteTitle="Confirm Delete"
                deleteMessage={`Are you sure you want to delete ${pickupLabel ? `Pickup ${pickupLabel}` : 'this pickup'}? This action cannot be undone.`}
                currentRegion={currentRegion}
                assetType="pickup_truck"
                onRegionTransfer={handleRegionTransfer}
                headerActions={
                    <AssetDetailHeaderActions
                        onOpenComments={() => setShowComments(true)}
                        onOpenHistory={() => setShowHistory(true)}
                        onOpenIssues={() => setShowIssues(true)}
                    />
                }
                footerActions={
                    canEditPickup && (
                        <RecordFooterActions
                            canSave
                            canDelete={canDeletePickup}
                            isSaving={isSaving}
                            onDelete={() => setShowDeleteConfirmation(true)}
                            onSave={handleSave}
                        />
                    )
                }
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
                        {showHistory && (
                            <HistoryViewSection
                                item={pickup}
                                onClose={() => setShowHistory(false)}
                                type="pickup-truck"
                            />
                        )}
                        {showComments && (
                            <CommentModalSection
                                itemId={pickup?.id}
                                itemNumber={pickup?.assigned || pickup?.vin || pickup?.id}
                                itemType="Pickup Truck"
                                onClose={() => setShowComments(false)}
                                service={PickupTruckService}
                            />
                        )}
                        {showIssues && (
                            <IssueModalSection
                                itemId={pickup?.id}
                                itemNumber={pickup?.assigned || pickup?.vin || pickup?.id}
                                itemType="Pickup Truck"
                                onClose={() => setShowIssues(false)}
                                service={PickupTruckService}
                            />
                        )}
                    </>
                }
            >
                <DetailViewSection.Section id="basic" title="Basic Information" icon="fas fa-truck-pickup">
                    <DetailViewSection.Card title="Pickup Details">
                        <div className="form-group">
                            <label htmlFor="record-assigned">Assigned</label>
                            <input
                                id="record-assigned"
                                type="text"
                                value={assigned}
                                onChange={(e) => setAssigned(e.target.value)}
                                className="form-control"
                                readOnly={!canEditPickup}
                            />
                        </div>
                        <div className="form-group">
                            <label htmlFor="record-status">Status</label>
                            <select
                                id="record-status"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                className={DETAIL_SELECT_CLS}
                                disabled={!canEditPickup}
                            >
                                <option value="">Select Status</option>
                                <option value="Active">Active</option>
                                <option value="Stationary">Stationary</option>
                                <option value="Spare">Spare</option>
                                <option value="In Shop">In Shop</option>
                                <option value="Retired">Retired</option>
                                <option value="Sold">Sold</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label id="record-plant-label">Assigned Plant</label>
                            <button
                                type="button"
                                id="record-plant"
                                aria-labelledby="record-plant-label record-plant"
                                className={detailFieldButtonCls(!canEditPickup)}
                                onClick={() => setShowPlantModal(true)}
                                disabled={!canEditPickup}
                            >
                                <span className="block truncate">{plantDisplayText}</span>
                            </button>
                        </div>
                        <div className="form-group">
                            <label htmlFor="record-mileage">Mileage</label>
                            <input
                                id="record-mileage"
                                type="number"
                                value={mileage}
                                onChange={(e) => setMileage(e.target.value)}
                                className="form-control tabular-nums"
                                readOnly={!canEditPickup}
                            />
                        </div>
                    </DetailViewSection.Card>
                    <AssetVehicleInfoCard
                        canEdit={canEditPickup}
                        make={make}
                        model={model}
                        setMake={setMake}
                        setModel={setModel}
                        setVin={setVin}
                        setYear={setYear}
                        vin={vin}
                        vinProps={{ maxLength: 17 }}
                        year={year}
                    >
                        <div className="form-group col-span-full">
                            <label htmlFor="record-comments">Comments</label>
                            <textarea
                                id="record-comments"
                                value={comments}
                                onChange={(e) => setComments(e.target.value)}
                                className="form-control"
                                rows={3}
                                readOnly={!canEditPickup}
                            />
                        </div>
                    </AssetVehicleInfoCard>
                </DetailViewSection.Section>
            </DetailViewSection>
        </>
    )
}
export default PickupTrucksDetailView
