import React, { useEffect, useState } from 'react'

import AssetFormGroup from '../../components/assets/AssetFormGroup'
import { DialogField } from '../../components/dialogs/Dialog'
import PlantPickerField from '../../components/plants/PlantPickerField'
import AddViewSection, { AddViewActions } from '../../components/sections/AddViewSection'
import usePlantPicker from '../../hooks/plants/usePlantPicker'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { Tractor } from '../../models/tractors/Tractor'
import { getSessionUserId } from '../../services/auth/SessionService'
import { TractorService } from '../../services/tractors/TractorService'
import DateUtility from '../../utils/dates/DateUtility'

/** Form to add a tractor. Needs a truck number, plant and freight type; blower is optional. */
function TractorAddView({ plants, onClose, onTractorAdded }) {
    const { preferences } = usePreferences()
    const [truckNumber, setTruckNumber] = useState('')
    const [status, setStatus] = useState('')
    const [hasBlower, setHasBlower] = useState(false)
    const [freight, setFreight] = useState('')
    const [hours, setHours] = useState('')
    const [isSaving, setIsSaving] = useState(false)
    const [error, setError] = useState('')
    const picker = usePlantPicker({
        plants,
        regionCode: preferences.selectedRegion?.code || '',
        regionFilter: true
    })

    useEffect(() => {
        TractorService.fetchTractors().catch((e) => console.error('Failed to prefetch tractors:', e))
    }, [])

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        if (!truckNumber) return setError('Truck number is required')
        if (!picker.assignedPlant) return setError('Plant is required')
        if (!freight) return setError('Freight is required')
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
            const newTractor = new Tractor({
                assigned_operator: '0',
                assigned_plant: picker.assignedPlant,
                cleanliness_rating: 1,
                created_at: now,
                freight,
                has_blower: hasBlower,
                hours: parsedHours,
                status,
                truck_number: truckNumber,
                updated_at: now,
                updated_by: userId,
                updated_last: now
            })
            const savedTractor = await TractorService.createTractor(newTractor, userId)
            if (!savedTractor) throw new Error('Failed to add tractor - no data returned from server')
            onTractorAdded(savedTractor)
            onClose()
        } catch (err) {
            setError(`Failed to add tractor: ${err.message || 'Unknown error'}`)
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <AddViewSection title="Add tractor" onClose={onClose} error={error}>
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
                <AssetFormGroup title="Equipment Details">
                    <DialogField label="Freight*" htmlFor="freight">
                        <select id="freight" value={freight} onChange={(e) => setFreight(e.target.value)} required>
                            <option value="">Select Freight</option>
                            <option value="Cement">Cement</option>
                            <option value="Aggregate">Aggregate</option>
                            <option value="Dump Truck">Dump Truck</option>
                        </select>
                    </DialogField>
                    <DialogField label="Has Blower" htmlFor="hasBlower">
                        <select
                            id="hasBlower"
                            value={hasBlower ? 'Yes' : 'No'}
                            onChange={(e) => setHasBlower(e.target.value === 'Yes')}
                        >
                            <option value="No">No</option>
                            <option value="Yes">Yes</option>
                        </select>
                    </DialogField>
                </AssetFormGroup>
                <AddViewActions isSaving={isSaving} label="Add tractor" onCancel={onClose} />
            </form>
        </AddViewSection>
    )
}

export default TractorAddView
