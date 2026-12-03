import React from 'react'

import AssetViewShell from '../../components/assets/AssetViewShell'
import EquipmentConfig from '../assets/configs/EquipmentConfig'

function EquipmentsView({
    title = 'Equipment Fleet',
    onSelectEquipment,
    embedded = false,
    initialSearch = '',
    exactMatch = false
}) {
    return (
        <AssetViewShell
            config={EquipmentConfig}
            embedded={embedded}
            exactMatch={exactMatch}
            initialSearch={initialSearch}
            onSelectItem={onSelectEquipment}
            title={title}
        />
    )
}

export default EquipmentsView
