import React, { Suspense } from 'react'

import { lazyWithRecovery } from '../../utils/network/ChunkRecoveryUtility'

/** The record of each fleet and the prop that names the asset. */
const RECORDS = {
    equipment: {
        idProp: 'equipmentId',
        view: lazyWithRecovery(() => import('../../views/equipment/EquipmentDetailView'))
    },
    mixers: { idProp: 'mixerId', view: lazyWithRecovery(() => import('../../views/mixers/MixerDetailView')) },
    pickups: {
        idProp: 'pickupId',
        view: lazyWithRecovery(() => import('../../views/pickup-trucks/PickupTrucksDetailView'))
    },
    tractors: { idProp: 'tractorId', view: lazyWithRecovery(() => import('../../views/tractors/TractorDetailView')) },
    trailers: { idProp: 'trailerId', view: lazyWithRecovery(() => import('../../views/trailers/TrailerDetailView')) }
}

/** A record opened from the board, over the dashboard, so closing it returns to the same row. */
export default function DashboardRecord({ fleet, id, onClose, statusChangedAt }) {
    const { idProp, view: View } = RECORDS[fleet]
    return (
        <Suspense fallback={null}>
            <View {...{ [idProp]: id }} onClose={onClose} statusChangedAt={statusChangedAt} />
        </Suspense>
    )
}
