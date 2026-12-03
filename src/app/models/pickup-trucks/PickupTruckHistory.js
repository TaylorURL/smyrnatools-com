import { AssetHistory } from '../../../models/histories/AssetHistory'

/** Pickup truck field-change history entry with snake_case API mapping.
 *  Uses `truck_id` (the canonical FK column for pickup-truck tables). */
export const PickupTruckHistory = AssetHistory({
    foreignKey: 'truckId',
    foreignKeyColumn: 'truck_id'
})
