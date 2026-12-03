import { AssetComment } from '../comments/AssetComment'

/** Equipment comment record with snake_case API mapping. */
export const EquipmentComment = AssetComment({
    foreignKey: 'equipmentId',
    foreignKeyColumn: 'equipment_id'
})
