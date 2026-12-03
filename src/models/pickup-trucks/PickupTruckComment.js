import { AssetComment } from '../comments/AssetComment'

/** A pickup truck comment. Its link column is `truck_id`, not `pickup_truck_id`. */
export const PickupTruckComment = AssetComment({
    foreignKey: 'truckId',
    foreignKeyColumn: 'truck_id'
})
