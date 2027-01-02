import { AssetComment } from '../comments/AssetComment'

export const MixerComment = AssetComment({
    foreignKey: 'mixerId',
    foreignKeyColumn: 'mixer_id'
})
