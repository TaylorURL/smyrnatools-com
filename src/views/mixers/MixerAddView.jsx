import React, { useEffect, useState } from 'react'

import AssetFormGroup from '../../components/assets/AssetFormGroup'
import { DialogField } from '../../components/dialogs/Dialog'
import PlantPickerField from '../../components/plants/PlantPickerField'
import AddViewSection, { AddViewActions } from '../../components/sections/AddViewSection'
import usePlantPicker from '../../hooks/plants/usePlantPicker'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { Mixer } from '../../models/mixers/Mixer'
import { getSessionUserId } from '../../services/auth/SessionService'
import { MixerService } from '../../services/mixers/MixerService'
import DateUtility from '../../utils/dates/DateUtility'

/** Form to add a mixer truck. Needs a truck number and plant; starts at cleanliness 5 with no
 *  operator ("0"). */
function MixerAddView({ plants, onClose, onMixerAdded }) {
    const { preferences } = usePreferences()
    const [truckNumber, setTruckNumber] = useState('')
    const [status, setStatus] = useState('')
    const [hours, setHours] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState('')
    const picker = usePlantPicker({
        plants,
        regionCode: preferences.selectedRegion?.code || '',
        regionFilter: true
    })

    useEffect(() => {
        // Warm the mixer cache so the post-add UI is responsive.
        MixerService.fetchMixers().catch((e) => console.error('Failed to prefetch mixers:', e))
    }, [])

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        if (!truckNumber) return setError('Truck number is required')
        if (!picker.assignedPlant) return setError('Plant is required')
        setIsSaving(true)
        try {
            const userId = getSessionUserId()
            if (!userId) throw new Error('User ID not available. Please log in again.')
            const now = DateUtility.formatDateForDb(new Date())
            const parsedHours =
                hours === '' || hours == null
                    ? null
                    : (() => {
                          const n = Number(hours)
                          return Number.isFinite(n) && n >= 0 ? n : null
                      })()
            const newMixer = new Mixer({
                assigned_operator: '0',
                assigned_plant: picker.assignedPlant,
                cleanliness_rating: 5,
                created_at: now,
                hours: parsedHours,
                status,
                truck_number: truckNumber,
                updated_at: now,
                updated_by: userId,
                updated_last: now
            })
            const savedMixer = await MixerService.createMixer(newMixer, userId)
            if (!savedMixer) throw new Error('Failed to add mixer - no data returned from server')
            onMixerAdded(savedMixer)
            onClose()
        } catch (err) {
            setError(`Failed to add mixer: ${err.message || 'Unknown error'}`)
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <AddViewSection title="Add mixer" onClose={onClose} error={error}>
            <form onSubmit={handleSubmit} autoComplete="off">
                <AssetFormGroup title="Basic Information">
                    <DialogField label="Truck Number*" htmlFor="truckNumber">
                        <input
                            id="truckNumber"
                            type="text"
                            inputMode="numeric"
                            value={truckNumber}
                            onChange={(e) => setTruckNumber(e.target.value)}
                            placeholder="Enter truck number"
                            required
                            autoFocus
                        />
                    </DialogField>
                    <DialogField label="Hours" htmlFor="hours">
                        <input
                            id="hours"
                            type="number"
                            value={hours}
                            onChange={(e) => setHours(e.target.value)}
                            placeholder="Enter hours"
                            min="0"
                            step="any"
                        />
                    </DialogField>
                </AssetFormGroup>
                <AssetFormGroup title="Assignment & Status">
                    <PlantPickerField {...picker} />
                    <DialogField label="Status" htmlFor="status">
                        <select id="status" value={status} onChange={(e) => setStatus(e.target.value)}>
                            <option value="">Select Status</option>
                            <option value="Spare">Spare</option>
                            <option value="In Shop">In Shop</option>
                            <option value="Retired">Retired</option>
                        </select>
                    </DialogField>
                </AssetFormGroup>
                <AddViewActions isSaving={isSaving} label="Add mixer" onCancel={onClose} />
            </form>
        </AddViewSection>
    )
}

export default MixerAddView
