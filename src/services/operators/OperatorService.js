import { Operator } from '../../models/operators/Operator'
import { OperatorHistory } from '../../models/operators/OperatorHistory'
import { isSameValue } from '../../utils/assets/AssetChangeUtility'
import { filterByRegionCodes, getDuplicateFieldValues } from '../../utils/assets/BaseAssetUtility'
import ValidationUtility from '../../utils/validations/ValidationUtility'
import {
    apiPost,
    apiPostOrThrow,
    apiPostRequireSuccess,
    fetchAllCountsFromTable,
    fetchStatusHistoryMap,
    notifyReplaced
} from '../assets/AssetRequestService'
import { Database } from '../database/DatabaseService'
import { MixerService } from '../mixers/MixerService'
import { TractorService } from '../tractors/TractorService'
import { UUIDService } from '../validations/UUIDService'

const SERVICE_PREFIX = '/operator-service'
const OPERATOR_COLUMNS =
    'assigned_trainer, automatic_restriction, created_at, employee_id, is_trainer, name, pending_start_date, phone, plant_code, position, rating, smyrna_id, status, updated_at'

/** The operator as the page loaded it, for the server to leave untouched fields alone. Nothing here is refused: a
 *  saved record can hold a value the form no longer accepts, and that is what the person is correcting. */
function loadedForSave(previous, update) {
    const { smyrnaId, ...rest } = new Operator(previous)
    const loaded = { ...Object.assign(new Operator({}), rest, { smyrnaId: null }).toApiFormat(), smyrna_id: smyrnaId }
    delete loaded.created_at
    delete loaded.updated_at
    for (const field of Object.keys(loaded)) {
        if (isSameValue(loaded[field], update[field])) loaded[field] = update[field]
    }
    return loaded
}

/** Operators through the `operator-service` edge function, which checks access. `getAll...` and
 *  `getOperatorByEmployeeId` return models; `fetchOperators`/`fetchTrainers` return plain rows. */
class OperatorServiceImpl {
    async fetchAllCommentsCounts(operatorIds) {
        return fetchAllCountsFromTable('operators_comments', 'operator_id', operatorIds)
    }
    /** Newest first. */
    async fetchComments(operatorId) {
        ValidationUtility.requireUUID(operatorId, 'Operator ID is required')
        const json = await apiPostOrThrow(
            `${SERVICE_PREFIX}/fetch-comments`,
            { operatorId },
            'Failed to fetch comments'
        )
        return json?.data ?? []
    }
    async addComment(operatorId, text, userId, permanent = false) {
        ValidationUtility.requireUUID(operatorId, 'Operator ID is required')
        if (!text?.trim()) throw new Error('Comment text is required')
        if (!userId) throw new Error('User ID is required')
        const json = await apiPostOrThrow(
            `${SERVICE_PREFIX}/add-comment`,
            { operatorId, permanent: permanent === true, text: text.trim(), userId },
            'Failed to add comment'
        )
        return json?.data ?? null
    }
    async deleteComment(commentId) {
        ValidationUtility.requireUUID(commentId, 'Comment ID is required')
        return apiPostRequireSuccess(`${SERVICE_PREFIX}/delete-comment`, { commentId }, 'Failed to delete comment')
    }
    async getAllOperators() {
        const json = await apiPostOrThrow(`${SERVICE_PREFIX}/list`, {}, 'Failed to fetch operators')
        return (json?.data ?? []).map((op) => new Operator(op))
    }
    /** Null for an unknown employee ID; throws only if the ID is not a UUID. */
    async getOperatorByEmployeeId(employeeId) {
        if (!employeeId || !ValidationUtility.isUUID(employeeId)) throw new Error('Invalid Employee ID')
        const { res, json } = await apiPost(`${SERVICE_PREFIX}/get-by-employee-id`, { employeeId })
        if (!res.ok) return null
        const data = json?.data ?? null
        if (!data) return null
        data.smyrna_id = data.smyrna_id ?? ''
        return new Operator(data)
    }
    /** An employee ID that is not a UUID is replaced rather than rejected, so a
     *  caller cannot choose the identifier a new operator ends up with. */
    async createOperator(operator) {
        const op = operator instanceof Operator ? operator : new Operator(operator)
        if (!ValidationUtility.isUUID(op.employeeId)) op.employeeId = await UUIDService.generateUUID()
        const json = await apiPostOrThrow(
            `${SERVICE_PREFIX}/create`,
            { operator: op.toApiFormat() },
            'Failed to create operator'
        )
        return new Operator(json?.data)
    }
    /** Moving an operator to another plant sets their Active mixers and tractors to Spare here, for every screen.
     *  `previous` is the operator as loaded; the server leaves fields that still match it alone. */
    async updateOperator(operator, previous = null) {
        if (!operator.employeeId || !ValidationUtility.isUUID(operator.employeeId))
            throw new Error('Invalid Employee ID')
        const op = operator instanceof Operator ? operator : new Operator(operator)
        const update = op.toApiFormat()
        delete update.created_at
        const loaded = previous ? loadedForSave(previous, update) : undefined
        const currentOperator = await this.getOperatorByEmployeeId(operator.employeeId)
        const isTransfer = !loaded || !isSameValue(loaded.plant_code, update.plant_code)
        if (isTransfer && currentOperator?.plantCode !== op.plantCode) {
            const [assignedMixers, assignedTractors] = await Promise.all([
                MixerService.getMixersByOperator(operator.employeeId),
                TractorService.getTractorsByOperator(operator.employeeId)
            ])
            const mixerUpdates = assignedMixers
                .filter((mixer) => mixer.status === 'Active')
                .map((mixer) =>
                    MixerService.updateMixer(
                        mixer.id,
                        { ...mixer, assignedOperator: null, status: 'Spare' },
                        undefined,
                        mixer
                    )
                )
            const tractorUpdates = assignedTractors
                .filter((tractor) => tractor.status === 'Active')
                .map((tractor) =>
                    TractorService.updateTractor(
                        tractor.id,
                        { ...tractor, assignedOperator: null, status: 'Spare' },
                        undefined,
                        tractor
                    )
                )
            await Promise.all([...mixerUpdates, ...tractorUpdates])
        }
        const json = await apiPostOrThrow(
            `${SERVICE_PREFIX}/update`,
            { operator: update, previous: loaded },
            'Failed to update operator'
        )
        notifyReplaced(json?.replaced)
        return new Operator(json?.data)
    }
    async deleteOperator(employeeId) {
        if (!employeeId || !ValidationUtility.isUUID(employeeId)) throw new Error('Invalid Employee ID')
        return apiPostRequireSuccess(`${SERVICE_PREFIX}/delete`, { employeeId }, 'Operator was not deleted')
    }
    /** Operators with `statusChangedAt` from history (or creation time). Throws on failure. */
    async loadOperators(regionCodes = null) {
        const { data, error } = await Database.from('operators').select(OPERATOR_COLUMNS)
        if (error) throw error
        const operatorIds = (data || []).map((op) => op.employee_id).filter(Boolean)
        const statusHistoryMap = await fetchStatusHistoryMap('operators_history', 'operator_id', operatorIds)
        const formattedOperators = data.map((op) => {
            const model = new Operator(op)
            return {
                ...model,
                phone: model.phone || '',
                rating: typeof op.rating === 'number' ? op.rating : Number(op.rating) || 0,
                smyrnaId: model.smyrnaId || '',
                statusChangedAt: statusHistoryMap[op.employee_id] || op.created_at || null
            }
        })
        return filterByRegionCodes(formattedOperators, regionCodes, 'plantCode')
    }

    /** `loadOperators`, but a failure gives an empty list. A caller that keeps the result must use `loadOperators`. */
    async fetchOperators(regionCodes = null) {
        try {
            return await this.loadOperators(regionCodes)
        } catch (err) {
            console.error('Failed to fetch operators:', err)
            return []
        }
    }

    async fetchTrainers() {
        try {
            const { data, error } = await Database.from('operators').select('employee_id, name').eq('is_trainer', true)
            if (error) throw error
            return data.map((t) => ({ employeeId: t.employee_id, name: t.name }))
        } catch (err) {
            console.error('Failed to fetch trainers:', err)
            return []
        }
    }
    /** Reached through HISTORY_SERVICE_MAP in useHistoryDataFetchers rather than
     *  by a direct call, so a search for callers finds none. */
    async getOperatorHistory(operatorId, limit = null) {
        const payload = { limit, operatorId }
        const json = await apiPostOrThrow(
            `${SERVICE_PREFIX}/fetch-history`,
            payload,
            'Failed to fetch operator history'
        )
        return (json?.data ?? []).map((entry) => new OperatorHistory(entry))
    }
    /** Case- and whitespace-insensitive, so "Bob Ray " and "bob ray" collide. */
    getDuplicateNames(operators) {
        return getDuplicateFieldValues(operators, (op) => {
            const key = (op?.name || '').trim().toLowerCase()
            return key || null
        })
    }
    async createHistoryEntry(operatorId, fieldName, oldValue, newValue, changedBy) {
        const json = await apiPostOrThrow(
            `${SERVICE_PREFIX}/add-history`,
            {
                changedBy,
                fieldName,
                newValue,
                oldValue,
                operatorId
            },
            'Failed to create history entry'
        )
        return json?.data
    }
}
export const OperatorService = new OperatorServiceImpl()
