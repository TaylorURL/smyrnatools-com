import React from 'react'

import DetailViewSection from '../../app/components/sections/DetailViewSection'
import { DETAIL_SELECT_CLS } from '../../app/constants/detailFormClasses'
import {
    MIXER_SHOP_STATUS_NOTES,
    MIXER_SHOP_STATUS_OPTIONS,
    MIXER_STATUS_OPTIONS
} from '../../app/constants/mixerDetailConstants'

/**
 * Truck Number, Status, and (when In Shop) Shop Status sub-selector. Status
 * change is async because moving away from Active while an operator is
 * assigned triggers an immediate save + unassign elsewhere.
 */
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
    const readOnlySelectClasses = !canEditMixer ? 'opacity-80 cursor-not-allowed' : ''

    return (
        <DetailViewSection.Card title="Truck Details" icon="fas fa-info-circle">
            <div className="form-group">
                <label>Truck Number</label>
                <input
                    type="text"
                    value={truckNumber}
                    onChange={(e) => onTruckNumberChange(e.target.value)}
                    className="form-control"
                    readOnly={!canEditMixer}
                />
            </div>
            <div className="form-group">
                <label>Status</label>
                <select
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
                    <div className="flex items-start gap-2 mt-2 px-3 py-2 rounded-md border border-[color:var(--tint-warning-line)] bg-[color:var(--notice-warning-bg)] text-[color:var(--notice-warning-strong)] text-[0.8125rem] leading-snug">
                        <i
                            className="fas fa-exclamation-triangle mt-0.5 text-[color:var(--notice-warning-icon)]"
                            aria-hidden="true"
                        />
                        <span>Cleanliness must be 3+ stars to set Active status</span>
                    </div>
                )}
            </div>
            {status === 'Spare' && (
                <div className="spare-status-note">
                    If this truck is not runnable, it needs to be set as &quot;In Shop&quot; with the appropriate shop
                    status selected
                </div>
            )}
            {status === 'In Shop' && (
                <div className="down-in-yard-container">
                    <div className="form-group mb-2">
                        <label>Shop Status</label>
                        <select
                            className={`${DETAIL_SELECT_CLS} ${readOnlySelectClasses}`}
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
                    <div className="down-in-yard-note text-text-secondary text-xs mt-1">{shopStatusNote}</div>
                </div>
            )}
        </DetailViewSection.Card>
    )
}
