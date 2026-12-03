import React from 'react'

import AssetViewShell from '../../components/assets/AssetViewShell'
import TrailerConfig from '../assets/configs/TrailerConfig'

function TrailersView({
    title = 'Trailer Fleet',
    onSelectTrailer,
    embedded = false,
    initialSearch = '',
    exactMatch = false
}) {
    return (
        <AssetViewShell
            config={TrailerConfig}
            embedded={embedded}
            exactMatch={exactMatch}
            initialSearch={initialSearch}
            onSelectItem={onSelectTrailer}
            title={title}
        />
    )
}

export default TrailersView
