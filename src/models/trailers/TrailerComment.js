import { AssetComment } from '../comments/AssetComment'

export const TrailerComment = AssetComment({
    foreignKey: 'trailerId',
    foreignKeyColumn: 'trailer_id'
})
