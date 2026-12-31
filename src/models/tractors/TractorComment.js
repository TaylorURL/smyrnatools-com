import { AssetComment } from '../comments/AssetComment'

export const TractorComment = AssetComment({
    foreignKey: 'tractorId',
    foreignKeyColumn: 'tractor_id'
})
