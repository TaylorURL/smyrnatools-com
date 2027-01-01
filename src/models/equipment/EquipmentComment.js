import { AssetComment } from '../comments/AssetComment'

export const EquipmentComment = AssetComment({
    foreignKey: 'equipmentId',
    foreignKeyColumn: 'equipment_id'
})
