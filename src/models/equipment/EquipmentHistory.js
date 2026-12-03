import { AssetHistory } from '../histories/AssetHistory'

/** Equipment field-change history entry with snake_case API mapping. */
export const EquipmentHistory = AssetHistory({
    foreignKey: 'equipmentId',
    foreignKeyColumn: 'equipment_id'
})
