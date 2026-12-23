import React, { useContext, useEffect, useState } from 'react'

import { ToastContext } from '../../context/messages/ToastContext'
import useAssetVerification from '../../hooks/assets/useAssetVerification'
import { MixerService } from '../../services/mixers/MixerService'
import { TractorService } from '../../services/tractors/TractorService'
import MixerConfig from '../assets/configs/MixerConfig'
import TractorConfig from '../assets/configs/TractorConfig'
import AssetVerifyDialog from '../assets/parts/AssetVerifyDialog'

const TRUCKS = {
    Mixer: { config: MixerConfig, fetchTruck: (id) => MixerService.fetchMixerById(id), service: MixerService },
    Tractor: { config: TractorConfig, fetchTruck: (id) => TractorService.fetchTractorById(id), service: TractorService }
}
// The dashboard loads its lists again after a check, so there is no list to change here.
const keepList = () => {}

/** The verify dialog for one truck of the work queue, over the dashboard. */
export default function DashboardVerify({ id, name, onClose, type }) {
    const { config, fetchTruck, service } = TRUCKS[type]
    const showToast = useContext(ToastContext)
    const [trucks, setTrucks] = useState([])
    const verification = useAssetVerification({
        config,
        items: trucks,
        setAllItems: keepList,
        setItems: keepList
    })
    const { handleSaveAndVerify, handleVerify } = verification

    useEffect(() => {
        let cancelled = false
        fetchTruck(id)
            .catch(() => null)
            .then((truck) => {
                if (cancelled) return
                if (truck) setTrucks([truck])
                else {
                    showToast(`Cannot load truck ${name}.`)
                    onClose()
                }
            })
        return () => {
            cancelled = true
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id])
    useEffect(() => {
        handleVerify(id)
    }, [handleVerify, id])

    return (
        <AssetVerifyDialog
            config={config}
            onClose={onClose}
            onSaveAndVerify={async () => {
                await handleSaveAndVerify()
                showToast(`Truck ${name} Verified`)
                onClose()
            }}
            service={service}
            verification={verification}
        />
    )
}
