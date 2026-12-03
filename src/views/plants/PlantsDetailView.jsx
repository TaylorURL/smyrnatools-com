import React, { useEffect, useMemo, useState } from 'react'

import PlantColocationEditor from '../../components/plants/PlantColocationEditor'
import PlantManagersEditor from '../../components/plants/PlantManagersEditor'
import DetailViewSection from '../../components/sections/DetailViewSection'
import { PlantService } from '../../services/plants/PlantService'

const getInitialManagerIds = (plant) => {
    const raw = plant?.manager_user_ids ?? plant?.managerUserIds
    return Array.isArray(raw) ? raw : []
}

const formatCoordinate = (value) => {
    if (value === null || value === undefined) return ''
    if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ''
    return String(value)
}

/** View and edit one plant, its managers and the plants sharing its site. Save makes three calls,
 *  so a failure can leave earlier parts saved; a full save calls `onUpdate`. */
function PlantsDetailView({ plant, onClose, onDelete, onUpdate }) {
    const plantCode = plant.plant_code || plant.plantCode || ''
    const [plantName, setPlantName] = useState(plant.plant_name || plant.plantName || '')
    const [plantAddress, setPlantAddress] = useState(plant.plant_address || plant.plantAddress || '')
    const [latitudeInput, setLatitudeInput] = useState(formatCoordinate(plant.latitude))
    const [longitudeInput, setLongitudeInput] = useState(formatCoordinate(plant.longitude))
    const [managerIds, setManagerIds] = useState(() => getInitialManagerIds(plant))
    // Codes of plants at the same site. Save gives them all one `location_group_id`.
    const [siblingPlantCodes, setSiblingPlantCodes] = useState([])
    const [allPlants, setAllPlants] = useState([])
    const [isSaving, setIsSaving] = useState(false)
    const [message, setMessage] = useState('')
    const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)

    // Loads all plants and picks the same-site ones: same `location_group_id`, plus codes in
    // `colocated_alias_codes`. This plant's fields come from that fresh list, not the prop.
    useEffect(() => {
        let cancelled = false
        ;(async () => {
            try {
                const list = await PlantService.fetchAllPlants()
                if (cancelled) return
                setAllPlants(list || [])
                const freshPlant = (list || []).find((p) => (p?.plantCode || p?.plant_code) === plantCode) || plant
                const groupId = freshPlant?.locationGroupId ?? freshPlant?.location_group_id ?? null
                const realSiblings = groupId
                    ? (list || [])
                          .filter((p) => p?.locationGroupId === groupId || p?.location_group_id === groupId)
                          .map((p) => p?.plantCode || p?.plant_code)
                          .filter((code) => code && code !== plantCode)
                    : []
                const aliasCodes = Array.isArray(freshPlant?.colocatedAliasCodes)
                    ? freshPlant.colocatedAliasCodes
                    : Array.isArray(freshPlant?.colocated_alias_codes)
                      ? freshPlant.colocated_alias_codes
                      : []
                const merged = Array.from(new Set([...realSiblings, ...aliasCodes].filter(Boolean)))
                setSiblingPlantCodes(merged)
            } catch {
                if (!cancelled) setAllPlants([])
            }
        })()
        return () => {
            cancelled = true
        }
    }, [plantCode, plant])

    const candidateSiblings = useMemo(
        () =>
            (allPlants || [])
                .filter((p) => (p?.plantCode || p?.plant_code) && (p?.plantCode || p?.plant_code) !== plantCode)
                .map((p) => ({
                    plantCode: p?.plantCode || p?.plant_code,
                    plantName: p?.plantName || p?.plant_name || ''
                }))
                .sort((a, b) => a.plantCode.localeCompare(b.plantCode)),
        [allPlants, plantCode]
    )

    const parseCoordinateInput = (raw) => {
        const trimmed = String(raw ?? '').trim()
        if (trimmed === '') return null
        const num = parseFloat(trimmed)
        if (!Number.isFinite(num)) return undefined
        return num
    }

    async function handleSave() {
        setIsSaving(true)
        setMessage('')
        const latitude = parseCoordinateInput(latitudeInput)
        const longitude = parseCoordinateInput(longitudeInput)
        if (latitude === undefined) {
            setMessage('Latitude must be a number between -90 and 90 (or blank).')
            setIsSaving(false)
            setTimeout(() => setMessage(''), 2500)
            return
        }
        if (longitude === undefined) {
            setMessage('Longitude must be a number between -180 and 180 (or blank).')
            setIsSaving(false)
            setTimeout(() => setMessage(''), 2500)
            return
        }
        if (latitude !== null && (latitude < -90 || latitude > 90)) {
            setMessage('Latitude must be between -90 and 90.')
            setIsSaving(false)
            setTimeout(() => setMessage(''), 2500)
            return
        }
        if (longitude !== null && (longitude < -180 || longitude > 180)) {
            setMessage('Longitude must be between -180 and 180.')
            setIsSaving(false)
            setTimeout(() => setMessage(''), 2500)
            return
        }
        try {
            await PlantService.updatePlant(plantCode, plantName, {
                latitude,
                longitude,
                plantAddress: plantAddress.trim()
            })
            const persisted = await PlantService.updatePlantManagers(plantCode, managerIds)
            setManagerIds(persisted)
            await PlantService.updatePlantColocation(plantCode, siblingPlantCodes)
            if (onUpdate) onUpdate(plantCode)
            setMessage('Changes saved')
            setTimeout(() => setMessage(''), 2000)
        } catch (error) {
            setMessage(error?.message || 'Error saving changes')
            setTimeout(() => setMessage(''), 2500)
        } finally {
            setIsSaving(false)
        }
    }
    async function handleDelete() {
        try {
            await PlantService.deletePlant(plantCode)
            if (onDelete) {
                onDelete(plantCode)
            } else {
                onClose()
            }
        } catch {
            setMessage('Failed to delete plant')
            setTimeout(() => setMessage(''), 2000)
        }
    }
    return (
        <DetailViewSection
            title={plantName || 'Plant Details'}
            subtitle={plantCode}
            icon="fas fa-industry"
            onClose={onClose}
            onBack={onClose}
            isSaving={isSaving}
            message={message}
            footerActions={
                <>
                    <button
                        type="button"
                        className="global-button-primary flex-1 justify-center"
                        onClick={handleSave}
                        disabled={isSaving}
                    >
                        <i className="fas fa-save"></i>
                        <span>{isSaving ? 'Saving...' : 'Save'}</span>
                    </button>
                    <button
                        type="button"
                        className="global-button-danger flex-1 justify-center"
                        onClick={() => setShowDeleteConfirmation(true)}
                        disabled={isSaving}
                    >
                        <i className="fas fa-trash-alt"></i>
                        <span>Delete</span>
                    </button>
                </>
            }
            showDeleteConfirmation={showDeleteConfirmation}
            onDeleteConfirm={handleDelete}
            onDeleteCancel={() => setShowDeleteConfirmation(false)}
            deleteTitle="Delete Plant"
            deleteMessage={`Are you sure you want to delete plant ${plantCode}? This action cannot be undone.`}
        >
            <DetailViewSection.Section id="info" title="Plant Information" icon="fas fa-industry">
                <DetailViewSection.Card title="Basic Information" icon="fas fa-id-card">
                    <div className="flex flex-col gap-1.5">
                        <label>Plant Code</label>
                        <input
                            type="text"
                            className="w-full h-9 rounded-[4px] border border-border-medium bg-bg-primary px-3 text-[13px] text-text-primary outline-none focus-visible:outline-none transition-colors focus:border-accent"
                            value={plantCode}
                            disabled
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label>Plant Name</label>
                        <input
                            type="text"
                            className="w-full h-9 rounded-[4px] border border-border-medium bg-bg-primary px-3 text-[13px] text-text-primary outline-none focus-visible:outline-none transition-colors focus:border-accent"
                            value={plantName}
                            onChange={(e) => setPlantName(e.target.value)}
                        />
                    </div>
                </DetailViewSection.Card>
                <DetailViewSection.Card title="Address & Location" icon="fas fa-location-dot">
                    <div className="flex flex-col gap-1.5">
                        <label>Street Address</label>
                        <input
                            type="text"
                            className="w-full h-9 rounded-[4px] border border-border-medium bg-bg-primary px-3 text-[13px] text-text-primary outline-none focus-visible:outline-none transition-colors focus:border-accent"
                            placeholder="123 Industry Blvd, Houston, TX 77001"
                            value={plantAddress}
                            onChange={(e) => setPlantAddress(e.target.value)}
                        />
                        <p className="text-[11.5px] text-text-tertiary">
                            Drives the Schedule tab&apos;s map and seeds driving-time estimates. Leave blank to clear.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                            <label>Latitude</label>
                            <input
                                type="text"
                                inputMode="decimal"
                                className="w-full h-9 rounded-[4px] border border-border-medium bg-bg-primary px-3 text-[13px] font-mono text-text-primary outline-none focus-visible:outline-none transition-colors focus:border-accent"
                                placeholder="29.7604"
                                value={latitudeInput}
                                onChange={(e) => setLatitudeInput(e.target.value)}
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label>Longitude</label>
                            <input
                                type="text"
                                inputMode="decimal"
                                className="w-full h-9 rounded-[4px] border border-border-medium bg-bg-primary px-3 text-[13px] font-mono text-text-primary outline-none focus-visible:outline-none transition-colors focus:border-accent"
                                placeholder="-95.3698"
                                value={longitudeInput}
                                onChange={(e) => setLongitudeInput(e.target.value)}
                            />
                        </div>
                    </div>
                    <p className="text-[11.5px] text-text-tertiary">
                        Optional. Provide explicit coordinates to skip geocoding, or leave blank to let the system
                        resolve from the address.
                    </p>
                </DetailViewSection.Card>
            </DetailViewSection.Section>
            <DetailViewSection.Section id="managers" title="Managers" icon="fas fa-user-tie">
                <DetailViewSection.Card title="Attached Managers" icon="fas fa-users">
                    <div className="text-[12px] text-text-secondary mb-3">
                        Attach one or more users from the Managers list to this plant. Saved on the next{' '}
                        <span className="font-semibold text-text-primary">Save</span>.
                    </div>
                    <PlantManagersEditor managerIds={managerIds} onChange={setManagerIds} disabled={isSaving} />
                </DetailViewSection.Card>
            </DetailViewSection.Section>
            <DetailViewSection.Section id="colocation" title="Co-location" icon="fas fa-link">
                <DetailViewSection.Card title="Same Physical Location" icon="fas fa-link">
                    <div className="text-[12px] text-text-secondary mb-3">
                        Check every plant code that shares this physical site. Statistics that compare plant-vs-plant
                        flow (Help &amp; Cross-Loading, etc.) treat co-located plants as one location instead of
                        counting same-site loads as cross-plant help. Saved on the next{' '}
                        <span className="font-semibold text-text-primary">Save</span>.
                    </div>
                    <PlantColocationEditor
                        candidates={candidateSiblings}
                        disabled={isSaving}
                        onChange={setSiblingPlantCodes}
                        selectedCodes={siblingPlantCodes}
                    />
                </DetailViewSection.Card>
            </DetailViewSection.Section>
        </DetailViewSection>
    )
}
export default PlantsDetailView
