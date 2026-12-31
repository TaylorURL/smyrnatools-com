import React, { useCallback, useEffect, useRef, useState } from 'react'

import { PlantService } from '../../services/plants/PlantService'
import Dialog from '../dialogs/Dialog'
import Notice from '../layout/Notice'
import PlantManagersEditor from './PlantManagersEditor'

const getManagerIds = (plant) => {
    if (Array.isArray(plant?.manager_user_ids)) return plant.manager_user_ids
    return Array.isArray(plant?.managerUserIds) ? plant.managerUserIds : []
}

/** The managers saved now with only what was added or removed here, so a save keeps what someone else changed meanwhile.
 *  When the plant can't be read again, the list is saved as shown. */
const mergeWithSaved = async (plantCode, loadedIds, editedIds) => {
    const plants = await PlantService.fetchAllPlants().catch(() => [])
    const saved = (plants || []).find((p) => (p?.plant_code || p?.plantCode) === plantCode)
    if (!saved) return editedIds
    const savedIds = getManagerIds(saved)
    return [
        ...savedIds.filter((id) => editedIds.includes(id) || !loadedIds.includes(id)),
        ...editedIds.filter((id) => !loadedIds.includes(id) && !savedIds.includes(id))
    ]
}

/** Edits one plant's managers from the plants list and saves with `updatePlantManagers`.
 *  `onSaved(ids)` updates the list after; it can't be closed while saving. */
export default function PlantManagersQuickEditModal({ plant, onClose, onSaved }) {
    const plantCode = plant?.plant_code || plant?.plantCode || ''
    const plantName = plant?.plant_name || plant?.plantName || plantCode
    const [loadedIds] = useState(() => getManagerIds(plant))
    const [managerIds, setManagerIds] = useState(loadedIds)
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState('')

    // One stable close for the dialog — it re-runs its focus handling when
    // `onClose` changes — that reads the latest prop and saving flag.
    const latestRef = useRef({ isSaving, onClose })
    useEffect(() => {
        latestRef.current = { isSaving, onClose }
    })
    const handleClose = useCallback(() => {
        if (!latestRef.current.isSaving) latestRef.current.onClose?.()
    }, [])

    const handleSave = async () => {
        if (!plantCode) return
        setIsSaving(true)
        setError('')
        try {
            const merged = await mergeWithSaved(plantCode, loadedIds, managerIds)
            const persisted = await PlantService.updatePlantManagers(plantCode, merged)
            onSaved?.(persisted)
            onClose?.()
        } catch (err) {
            setError(err?.message || 'Failed to save managers')
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <Dialog
            open
            onClose={handleClose}
            size="md"
            eyebrow={[plantCode && `Plant ${plantCode}`, plantName !== plantCode && plantName]
                .filter(Boolean)
                .join(' · ')}
            title="Managers"
            footer={
                <>
                    <button type="button" onClick={handleClose} disabled={isSaving} className="btn-secondary">
                        Cancel
                    </button>
                    <button type="button" onClick={handleSave} disabled={isSaving} className="btn-primary">
                        {isSaving && <i className="fas fa-spinner fa-spin text-[12px]" aria-hidden="true" />}
                        {isSaving ? 'Saving…' : 'Save managers'}
                    </button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <PlantManagersEditor managerIds={managerIds} onChange={setManagerIds} disabled={isSaving} />
                {error && (
                    <Notice tone="danger" role="alert" aria-live="assertive">
                        {error}
                    </Notice>
                )}
            </div>
        </Dialog>
    )
}
