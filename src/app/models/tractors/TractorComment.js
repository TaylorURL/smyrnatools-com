import { AssetComment } from '../../../models/comments/AssetComment'

/** Tractor comment record with snake_case API mapping. */
export const TractorComment = AssetComment({
    foreignKey: 'tractorId',
    foreignKeyColumn: 'tractor_id'
})
