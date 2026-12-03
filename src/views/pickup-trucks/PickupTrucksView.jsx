import React from 'react'

import AssetViewShell from '../../components/assets/AssetViewShell'
import PickupTruckConfig from '../assets/configs/PickupTruckConfig'

function PickupTrucksView({ title = 'Pickup Trucks' }) {
    return <AssetViewShell config={PickupTruckConfig} title={title} />
}

export default PickupTrucksView
