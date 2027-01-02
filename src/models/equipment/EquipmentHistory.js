import { AssetHistory } from '../histories/AssetHistory'

export const EquipmentHistory = AssetHistory({
    foreignKey: 'equipmentId',
    foreignKeyColumn: 'equipment_id'
})
