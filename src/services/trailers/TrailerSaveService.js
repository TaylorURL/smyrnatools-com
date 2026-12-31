import Trailer from '../../models/trailers/Trailer'
import { keepLoadedValues } from '../../utils/assets/AssetChangeUtility'
import { Database } from '../database/DatabaseService'
import { UserService } from '../users/UserService'
import { TrailerService } from './TrailerService'

const VALID_TRAILER_TYPES = ['Cement', 'End Dump']

/** The editable trailer fields as saved, used by the detail view to spot unsaved changes. */
function buildOriginalValuesFromTrailer(updatedTrailer) {
    return {
        assignedPlant: updatedTrailer.assignedPlant,
        assignedTractor: updatedTrailer.assignedTractor,
        cleanlinessRating: updatedTrailer.cleanlinessRating,
        status: updatedTrailer.status,
        trailerNumber: updatedTrailer.trailerNumber,
        trailerType: updatedTrailer.trailerType
    }
}

/** Pushes a freshly-fetched trailer record into every individual field setter
 *  that backs the detail-view form. Centralizes the repeated state-sync block. */
export function applyTrailerToFormState(updatedTrailer, setters) {
    setters.setTrailer(updatedTrailer)
    setters.setTrailerNumber(updatedTrailer.trailerNumber || '')
    setters.setAssignedPlant(updatedTrailer.assignedPlant || '')
    setters.setTrailerType(updatedTrailer.trailerType || '')
    setters.setCleanlinessRating(updatedTrailer.cleanlinessRating || 0)
    setters.setStatus(updatedTrailer.status || '')
    setters.setOriginalValues(buildOriginalValuesFromTrailer(updatedTrailer))
}

/** The override value if the key is set (even to null), otherwise the current value. */
function pickOverride(overrideValues, key, fallback) {
    return Object.prototype.hasOwnProperty.call(overrideValues, key) ? overrideValues[key] : fallback
}

/** Status to save: Active with no tractor becomes Spare, adding a tractor makes it Active, and an
 *  override always wins. */
function resolveStatusForSave(overrideValues, currentStatus, currentAssignedTractor) {
    let statusValue = pickOverride(overrideValues, 'status', currentStatus)
    const assignedTractorValue = pickOverride(overrideValues, 'assignedTractor', currentAssignedTractor)
    if (
        (!assignedTractorValue || assignedTractorValue === '' || assignedTractorValue === null) &&
        statusValue === 'Active'
    ) {
        statusValue = 'Spare'
    }
    if (assignedTractorValue && statusValue !== 'Active') {
        statusValue = 'Active'
    }
    if (Object.prototype.hasOwnProperty.call(overrideValues, 'status')) {
        statusValue = overrideValues.status
    }
    return statusValue
}

/** Verifies that a status change to "In Shop" is allowed (at least one open
 *  maintenance issue). Returns true when transition is permitted. */
async function canTransitionToInShop(trailer, originalStatus, nextStatus) {
    if (nextStatus !== 'In Shop' || originalStatus === 'In Shop') return true
    const { data: openIssues } = await Database.from('trailers_maintenance')
        .select('id')
        .eq('trailer_id', trailer.id)
        .is('time_completed', null)
    return Array.isArray(openIssues) && openIssues.length > 0
}

/** Save handler core. Performs validation, persists via TrailerService, and
 *  applies the result to form state through the provided setter bag. */
export async function saveTrailerWithOverrides({ trailer, current, overrideValues, setters, deps }) {
    if (!trailer?.id) {
        alert('Error: Cannot save trailer with undefined ID')
        return
    }
    deps.setIsSaving(true)
    try {
        const userObj = await UserService.getCurrentUser()
        const userId = typeof userObj === 'object' && userObj !== null ? userObj.id : userObj
        const assignedTractorValue = pickOverride(overrideValues, 'assignedTractor', current.assignedTractor)
        let trailerTypeValue = pickOverride(overrideValues, 'trailerType', current.trailerType)
        let statusValue = resolveStatusForSave(overrideValues, current.status, current.assignedTractor)
        const allowed = await canTransitionToInShop(trailer, current.originalStatus, statusValue)
        if (!allowed) {
            deps.setIsSaving(false)
            deps.setMessage(
                'Cannot change status to "In Shop" without having at least one open issue. Please add an issue first.'
            )
            setTimeout(() => deps.setMessage(''), 5000)
            return
        }
        if (!VALID_TRAILER_TYPES.includes(trailerTypeValue)) {
            trailerTypeValue = 'Cement'
        }
        const trailerForHistory = {
            ...trailer,
            assignedTractor: pickOverride(overrideValues, 'prevAssignedTractor', trailer.assignedTractor)
        }
        let cleanlinessValue = overrideValues.cleanlinessRating ?? current.cleanlinessRating
        if (!cleanlinessValue || isNaN(cleanlinessValue) || cleanlinessValue < 1) cleanlinessValue = 1
        const edited = new Trailer({
            assigned_plant: overrideValues.assignedPlant ?? current.assignedPlant,
            assigned_tractor: assignedTractorValue || null,
            cleanliness_rating: cleanlinessValue,
            created_at: trailer.createdAt,
            id: trailer.id,
            status: statusValue,
            trailer_number: overrideValues.trailerNumber ?? current.trailerNumber,
            trailer_type: trailerTypeValue,
            updated_at: new Date().toISOString(),
            updated_by: userId,
            updated_last: trailer.updatedLast
        })
        const changes = keepLoadedValues(edited, trailer, {
            cleanlinessRating: Math.max(Number(trailer.cleanlinessRating) || 1, 1)
        })
        const saved = await TrailerService.updateTrailer(trailer.id, changes, userId, trailerForHistory)
        const updatedTrailer = saved ?? edited
        setters.setTrailer(updatedTrailer)
        setters.setTrailerNumber(updatedTrailer.trailerNumber || '')
        setters.setAssignedPlant(updatedTrailer.assignedPlant || '')
        setters.setTrailerType(updatedTrailer.trailerType || '')
        setters.setAssignedTractor(updatedTrailer.assignedTractor || '')
        setters.setCleanlinessRating(updatedTrailer.cleanlinessRating || 0)
        setters.setStatus(updatedTrailer.status || '')
        deps.setMessage('Changes saved successfully!')
        setTimeout(() => deps.setMessage(''), 5000)
        setters.setOriginalValues(buildOriginalValuesFromTrailer(updatedTrailer))
        deps.setHasUnsavedChanges(false)
    } catch (error) {
        let errorMessage = 'Unknown error'
        if (error.message && typeof error.message === 'string') {
            if (error.message.includes('duplicate key') && error.message.includes('trailers_trailer_number_key')) {
                errorMessage = `This trailer number already exists. Please use a different trailer number.`
            } else {
                errorMessage = error.message
            }
        }
        alert(`Error saving changes: ${errorMessage}`)
    } finally {
        deps.setIsSaving(false)
    }
}
