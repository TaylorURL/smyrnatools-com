import React from 'react'

import Notice from '../../../components/layout/Notice'
import DetailViewSection from '../../../components/sections/DetailViewSection'
import {
    MIXER_SHOP_STATUS_NOTES,
    MIXER_SHOP_STATUS_OPTIONS,
    MIXER_STATUS_OPTIONS
} from '../../../constants/mixers/MixerDetailConstants'
import { DETAIL_SELECT_CLS } from '../../../constants/sections/DetailFormConstants'

/** Truck number, status, and shop status when In Shop. Changing status is async because leaving
 *  Active with an operator assigned saves and unassigns right away. */
export default function MixerTruckDetailsCard({
    canEditMixer,
    isCleanlinessBlocking,
    onStatusChange,
    onTruckNumberChange,
    setShopStatus,
    shopStatus,
    status,
    truckNumber
}) {
    const shopStatusNote = MIXER_SHOP_STATUS_NOTES[shopStatus] || MIXER_SHOP_STATUS_NOTES.in_shop

    return (
        <DetailViewSection.Card title="Truck Details">
            <div className="form-group">
                <label htmlFor="record-number">Truck Number</label>
                <input
                    id="record-number"
                    type="text"
                    value={truckNumber}
                    onChange={(e) => onTruckNumberChange(e.target.value)}
                    className="form-control"
                    readOnly={!canEditMixer}
                />
            </div>
            <div className="form-group">
                <label htmlFor="record-status">Status</label>
                <select
                    id="record-status"
                    value={status}
                    onChange={(e) => {
                        const newStatus = e.target.value
                        if (isCleanlinessBlocking && newStatus === 'Active') return
                        onStatusChange(newStatus)
                    }}
                    disabled={!canEditMixer}
                    className={DETAIL_SELECT_CLS}
                >
                    <option value="">Select Status</option>
                    {MIXER_STATUS_OPTIONS.map((option) => (
                        <option
                            key={option.value}
                            value={option.value}
                            disabled={option.value === 'Active' && isCleanlinessBlocking}
                        >
                            {option.label}
                            {option.value === 'Active' && isCleanlinessBlocking ? ' (Requires 3+ stars)' : ''}
                        </option>
                    ))}
                </select>
                {isCleanlinessBlocking && (
                    <Notice className="mt-2">Cleanliness must be 3+ stars to set Active status</Notice>
                )}
            </div>
            {status === 'Spare' && (
                <Notice>
                    If this truck is not runnable, it needs to be set as &quot;In Shop&quot; with the appropriate shop
                    status selected
                </Notice>
            )}
            {status === 'In Shop' && (
                <>
                    <div className="form-group">
                        <label htmlFor="record-shop-status">Shop Status</label>
                        <select
                            id="record-shop-status"
                            className={DETAIL_SELECT_CLS}
                            value={shopStatus || 'in_shop'}
                            onChange={(e) => canEditMixer && setShopStatus(e.target.value)}
                            disabled={!canEditMixer}
                        >
                            {MIXER_SHOP_STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    <Notice tone="info">{shopStatusNote}</Notice>
                </>
            )}
        </DetailViewSection.Card>
    )
}
