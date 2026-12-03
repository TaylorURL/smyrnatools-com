import React from 'react'

import AssetViewShell from '../../components/assets/AssetViewShell'
import MixerConfig from '../assets/configs/MixerConfig'

function MixersView({
    title = 'Mixer Fleet',
    onSelectMixer,
    setSelectedView,
    embedded = false,
    initialSearch = '',
    exactMatch = false
}) {
    return (
        <AssetViewShell
            config={MixerConfig}
            embedded={embedded}
            exactMatch={exactMatch}
            initialSearch={initialSearch}
            onSelectItem={onSelectMixer}
            setSelectedView={setSelectedView}
            title={title}
        />
    )
}

export default MixersView
