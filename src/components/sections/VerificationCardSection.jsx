/* eslint-disable react/forbid-dom-props */
import React, { useEffect, useState } from 'react'

import { fetchRecentChanges, resolveChangeNames } from '../../services/histories/AssetHistoryService'
import { formatCentralDate } from '../../utils/plans/PlanUtility'

/** Verification card on asset pages: state, verify button, checklist and recent changes. Only
 *  mixers and tractors show changes. */
function VerificationCardSection({
    isVerified,
    verificationLabel,
    verificationItems = [],
    onVerify,
    canEdit = true,
    verificationDisabled = false,
    noticeText = null,
    lastVerifiedDate = null,
    lastChangedDate = null,
    assetId = null,
    assetType = null
}) {
    const [recentHistory, setRecentHistory] = useState([])
    const [resolvedNames, setResolvedNames] = useState({})
    // Clear first: the card is reused between assets, so one with no history would otherwise
    // show the previous asset's changes.
    useEffect(() => {
        let cancelled = false
        setRecentHistory([])
        setResolvedNames({})
        if (!assetId || !['mixer', 'tractor'].includes(assetType)) return
        const fetchHistory = async () => {
            const rows = await fetchRecentChanges(assetType, assetId)
            const names = rows.length > 0 ? await resolveChangeNames(rows) : {}
            if (cancelled) return
            setResolvedNames(names)
            setRecentHistory(rows)
        }
        fetchHistory()
        return () => {
            cancelled = true
        }
    }, [assetId, assetType])
    const formatFieldName = (fieldName) => {
        if (!fieldName) return 'Unknown'
        const fieldLabels = {
            assigned_operator: 'Operator',
            assigned_plant: 'Plant',
            cleanliness_rating: 'Cleanliness',
            drum_type: 'Drum Type',
            last_service: 'Last Service',
            make: 'Make',
            model: 'Model',
            status: 'Status',
            tractor_number: 'Tractor #',
            truck_number: 'Truck #',
            vin: 'VIN',
            year: 'Year'
        }
        return fieldLabels[fieldName] || fieldName.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    }
    const formatValue = (value, fieldName) => {
        if (!value || value === 'null') return 'None'
        if (resolvedNames[value]) return resolvedNames[value]
        if (fieldName === 'cleanliness_rating') return `${value} stars`
        return value
    }
    const getDaysSince = (dateStr) => {
        if (!dateStr) return null
        const date = new Date(dateStr)
        const now = new Date()
        const diffMs = now - date
        return Math.floor(diffMs / (1000 * 60 * 60 * 24))
    }
    const formatRelativeTime = (dateStr) => {
        if (!dateStr) return 'Never'
        const days = getDaysSince(dateStr)
        if (days === 0) return 'Today'
        if (days === 1) return 'Yesterday'
        if (days < 7) return `${days} days ago`
        if (days < 30) return `${Math.floor(days / 7)} week${Math.floor(days / 7) > 1 ? 's' : ''} ago`
        return formatCentralDate(dateStr)
    }
    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                    <i
                        className={`fas ${isVerified ? 'fa-check' : 'fa-hourglass-half'} w-5 text-center text-[20px] text-accent`}
                        aria-hidden="true"
                    ></i>
                    <div className="min-w-0">
                        <div className="font-heading text-[15px] font-semibold text-text-primary">
                            {isVerified ? 'Verified' : verificationLabel || 'Needs Verification'}
                        </div>
                        <div className="text-text-secondary text-xs">
                            {lastVerifiedDate
                                ? `Last verified ${formatRelativeTime(lastVerifiedDate)}`
                                : 'Never verified'}{' '}
                            · Changed {formatRelativeTime(lastChangedDate)}
                        </div>
                    </div>
                </div>
                {!isVerified && canEdit && !verificationDisabled && (
                    <button type="button" onClick={onVerify} data-verify-trigger="true" className="btn-primary">
                        <i className="fas fa-check text-[12px]"></i>
                        Verify Now
                    </button>
                )}
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))] gap-4 border-t border-border-light pt-4">
                {verificationItems.map((item, index) => (
                    <div key={index} className="flex min-w-0 items-start gap-3" title={item.title || ''}>
                        {/* An item may bring its own colours (a red calendar when lapsed);
                            otherwise the icon uses the accent. */}
                        <i
                            className={`${item.icon} w-5 pt-1 text-center text-sm text-accent`}
                            style={item.iconStyle}
                        ></i>
                        <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium text-text-secondary">{item.label}</div>
                            <div
                                className="break-words text-[13px] font-medium text-text-primary"
                                style={item.valueStyle}
                            >
                                {item.value}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            {recentHistory.length > 0 && (
                <div className="border-t border-border-light pt-4">
                    <div className="mb-1 text-xs font-medium text-text-secondary">Recent Changes</div>
                    <div className="flex flex-col divide-y divide-border-light">
                        {recentHistory.slice(0, 4).map((entry, index) => (
                            <div key={index} className="flex gap-3 py-2 text-xs text-text-secondary">
                                <div className="w-20 shrink-0 tabular-nums">{formatRelativeTime(entry.changed_at)}</div>
                                <div className="min-w-0 flex-1 break-words">
                                    <span className="font-semibold">{formatFieldName(entry.field_name)}</span>
                                    <span> changed from </span>
                                    <span>{formatValue(entry.old_value, entry.field_name)}</span>
                                    <span> to </span>
                                    <span>{formatValue(entry.new_value, entry.field_name)}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            {noticeText && (
                <div className="flex items-start gap-2 border-t border-border-light pt-4">
                    <i className="fas fa-info-circle pt-1 text-xs text-accent"></i>
                    <p className="text-text-secondary text-xs leading-relaxed m-0">{noticeText}</p>
                </div>
            )}
        </div>
    )
}
export default VerificationCardSection
