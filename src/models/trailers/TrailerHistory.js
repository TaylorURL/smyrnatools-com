import { AssetHistory } from '../histories/AssetHistory'

export const TrailerHistory = AssetHistory({
    foreignKey: 'trailerId',
    foreignKeyColumn: 'trailer_id'
})
