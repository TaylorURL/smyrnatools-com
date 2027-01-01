import { Mixer } from '../../models/mixers/Mixer'
import { MixerComment } from '../../models/mixers/MixerComment'
import { MixerHistory } from '../../models/mixers/MixerHistory'
import VerifiedUtility from '../../utils/verifications/VerifiedUtility'
import AssetCleanupService from '../assets/AssetCleanupService'
import { createAssetService } from '../assets/BaseAssetService'

const SERVICE_PREFIX = '/mixer-service'

/** Adds `isVerified()` to a mixer. It reads the fields each time, so edits are reflected. */
function enrichMixerWithVerification(mixer) {
    if (!mixer) return mixer
    mixer.isVerified = () => VerifiedUtility.isVerified(mixer.updatedLast, mixer.updatedAt, mixer.updatedBy)
    return mixer
}

const base = createAssetService({
    clearOperatorOnPlantChange: true,
    commentModelFn: MixerComment.fromRow,
    commentsTable: 'mixers_comments',
    enrichFn: enrichMixerWithVerification,
    entityIdParam: 'mixerId',
    entityKey: 'mixer',
    entityName: 'Mixer',
    historyTable: 'mixers_history',
    idColumn: 'mixer_id',
    issuesTable: 'mixers_maintenance',
    parseHistoryRow: (row) => new MixerHistory(row),
    parseRow: (row) => (row ? new Mixer(row) : null),
    servicePrefix: SERVICE_PREFIX,
    uppercaseVin: true
})

/** Mixer create, read, update, delete, history, comments, issues and verify, built on
 *  `createAssetService`. */
export const MixerService = {
    ...base,
    /** Sets every mixer with no operator to Spare. Uses the list given, or loads all mixers. */
    cleanupNullOperators(mixers = null) {
        return AssetCleanupService.cleanupNullOperators(
            mixers,
            (id, updates, userId) => this.updateMixer(id, updates, userId),
            () => this.getAllMixers()
        )
    },

    createMixer(mixer, userId) {
        return base._base.create(mixer, userId)
    },

    deleteMixer(id) {
        return base._base.delete(id)
    },

    fetchMixerById(id) {
        return base._base.fetchById(id)
    },

    fetchMixers() {
        return this.getAllMixers()
    },

    fetchMixersWithDetails(regionCodes = null) {
        return base._base.fetchWithDetails(regionCodes)
    },

    getAllMixers() {
        return base._base.getAll()
    },

    /** Fetches change history for a mixer. Invoked dynamically via
     *  HISTORY_SERVICE_MAP in useHistoryDataFetchers. */
    getMixerHistory(mixerId, limit = null) {
        return base._base.getHistory(mixerId, limit)
    },

    getMixersByOperator(operatorId) {
        return base._base.getByOperator(operatorId)
    },

    async searchMixersByVin(query) {
        const rows = await base._base.searchByVin(query)
        return rows.map(enrichMixerWithVerification)
    },

    searchMixersByVinProcessed(query) {
        return this.searchMixersByVin(query)
    },

    updateMixer(mixerId, mixer, userId, prevMixerState = null) {
        return base._base.update(mixerId, mixer, userId, prevMixerState)
    },

    verifyMixer(mixerId, userId) {
        return base._base.verify(mixerId, userId)
    }
}
