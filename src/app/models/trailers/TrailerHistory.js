import { AssetHistory } from '../../../models/histories/AssetHistory'

/** Trailer field-change history entry with snake_case API mapping. */
export const TrailerHistory = AssetHistory({
    foreignKey: 'trailerId',
    foreignKeyColumn: 'trailer_id'
})
