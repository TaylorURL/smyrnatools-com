import React from 'react'

import AssetViewShell from '../../../components/assets/AssetViewShell'
import TractorConfig from '../configs/TractorConfig'

function TractorsView({
    title = 'Tractor Fleet',
    setSelectedView,
    embedded = false,
    initialSearch = '',
    exactMatch = false
}) {
    return (
        <AssetViewShell
            config={TractorConfig}
            embedded={embedded}
            exactMatch={exactMatch}
            initialSearch={initialSearch}
            setSelectedView={setSelectedView}
            title={title}
        />
    )
}

export default TractorsView
