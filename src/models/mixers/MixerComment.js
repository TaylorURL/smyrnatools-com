import { AssetComment } from '../comments/AssetComment'

/** Mixer comment record with snake_case API mapping. */
export const MixerComment = AssetComment({
    foreignKey: 'mixerId',
    foreignKeyColumn: 'mixer_id'
})
