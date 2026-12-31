import { AssetHistory } from '../histories/AssetHistory'

export const PickupTruckHistory = AssetHistory({
    foreignKey: 'truckId',
    foreignKeyColumn: 'truck_id'
})
