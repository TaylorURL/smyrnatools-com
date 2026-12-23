import React, { Suspense } from 'react'

import { lazyWithRecovery } from '../../utils/network/ChunkRecoveryUtility'

/** The record page of each kind of row in the work queue, and the prop its ID goes in. */
const RECORDS = {
    Equipment: [lazyWithRecovery(() => import('../../views/equipment/EquipmentDetailView')), 'equipmentId'],
    Mixer: [lazyWithRecovery(() => import('../../views/mixers/MixerDetailView')), 'mixerId'],
    Operator: [lazyWithRecovery(() => import('../../views/operators/OperatorDetailView')), 'operatorId'],
    Pickup: [lazyWithRecovery(() => import('../../views/pickup-trucks/PickupTrucksDetailView')), 'pickupId'],
    Tractor: [lazyWithRecovery(() => import('../../views/tractors/TractorDetailView')), 'tractorId'],
    Trailer: [lazyWithRecovery(() => import('../../views/trailers/TrailerDetailView')), 'trailerId']
}

/** The record opened from the dashboard. It covers the page, and closing it shows the queue again
 *  where it was. `statusChangedAt` is known for vehicles in the shop. */
export default function DashboardRecord({ id, onClose, statusChangedAt, type }) {
    const [RecordView, idProp] = RECORDS[type]
    return (
        <Suspense fallback={null}>
            <RecordView {...{ [idProp]: id }} onClose={onClose} statusChangedAt={statusChangedAt} />
        </Suspense>
    )
}
