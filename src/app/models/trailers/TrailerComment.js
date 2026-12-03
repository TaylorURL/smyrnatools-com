import { AssetComment } from '../../../models/comments/AssetComment'

/** Trailer comment record with snake_case API mapping. */
export const TrailerComment = AssetComment({
    foreignKey: 'trailerId',
    foreignKeyColumn: 'trailer_id'
})
