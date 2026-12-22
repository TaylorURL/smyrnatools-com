import React, { useEffect, useState } from 'react'

import AssetFormGroup from '../../components/assets/AssetFormGroup'
import { DialogField } from '../../components/dialogs/Dialog'
import PlantPickerField from '../../components/plants/PlantPickerField'
import AddViewSection, { AddViewActions } from '../../components/sections/AddViewSection'
import usePlantPicker from '../../hooks/plants/usePlantPicker'
import Trailer from '../../models/trailers/Trailer'
import { getSessionUserId } from '../../services/auth/SessionService'
import { TrailerService } from '../../services/trailers/TrailerService'
import DateUtility from '../../utils/dates/DateUtility'

/** Form to add a trailer. Needs a number and plant; also takes a type and cleanliness rating. */
function TrailerAddView({ plants, onClose, onTrailerAdded }) {
    const [trailerNumber, setTrailerNumber] = useState('')
    const [trailerType, setTrailerType] = useState('Cement')
    const [cleanlinessRating, setCleanlinessRating] = useState(1)
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState('')
    const picker = usePlantPicker({ plants })

    useEffect(() => {
        TrailerService.fetchTrailers().catch((e) => console.error('Failed to prefetch trailers:', e))
    }, [])

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        if (!trailerNumber) return setError('Trailer number is required')
        if (!picker.assignedPlant) return setError('Plant is required')
        setIsSaving(true)
        try {
            const userId = getSessionUserId()
            if (!userId) throw new Error('User ID not available. Please log in again.')
            const now = DateUtility.formatDateForDb(new Date())
            const newTrailer = new Trailer({
                assigned_plant: picker.assignedPlant,
                assigned_tractor: null,
                cleanliness_rating: cleanlinessRating,
                created_at: now,
                trailer_number: trailerNumber,
                trailer_type: trailerType,
                updated_at: now,
                updated_by: userId,
                updated_last: now
            })
            const savedTrailer = await TrailerService.createTrailer(newTrailer, userId)
            if (!savedTrailer) throw new Error('Failed to add trailer - no data returned from server')
            onTrailerAdded(savedTrailer)
            onClose()
        } catch (err) {
            setError(`Failed to add trailer: ${err.message || 'Unknown error'}`)
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <AddViewSection title="Add trailer" onClose={onClose} error={error}>
            <form onSubmit={handleSubmit} autoComplete="off">
                <AssetFormGroup title="Basic Information">
                    <DialogField label="Trailer Number*" htmlFor="trailerNumber">
                        <input
                            id="trailerNumber"
                            type="text"
                            inputMode="numeric"
                            value={trailerNumber}
                            onChange={(e) => setTrailerNumber(e.target.value)}
                            placeholder="Enter trailer number"
                            required
                            autoFocus
                        />
                    </DialogField>
                </AssetFormGroup>
                <AssetFormGroup title="Assignment & Type">
                    <PlantPickerField {...picker} />
                    <DialogField label="Trailer Type" htmlFor="trailerType">
                        <select id="trailerType" value={trailerType} onChange={(e) => setTrailerType(e.target.value)}>
                            <option value="Cement">Cement</option>
                            <option value="End Dump">End Dump</option>
                        </select>
                    </DialogField>
                </AssetFormGroup>
                <AssetFormGroup title="Condition">
                    <DialogField label="Cleanliness Rating" htmlFor="cleanlinessRating">
                        <select
                            id="cleanlinessRating"
                            value={cleanlinessRating}
                            onChange={(e) => setCleanlinessRating(Number(e.target.value))}
                        >
                            {[1, 2, 3, 4, 5].map((rating) => (
                                <option key={rating} value={rating}>
                                    {rating} Star{rating > 1 ? 's' : ''}
                                </option>
                            ))}
                        </select>
                    </DialogField>
                </AssetFormGroup>
                <AddViewActions isSaving={isSaving} label="Add trailer" onCancel={onClose} />
            </form>
        </AddViewSection>
    )
}

export default TrailerAddView
