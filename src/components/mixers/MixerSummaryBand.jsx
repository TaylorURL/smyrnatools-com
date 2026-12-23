import React from 'react'

import { getStatusTone } from '../../constants/statuses/StatusPaletteConstants'
import { DateUtility } from '../../utils/dates/DateUtility'
import { formatCentralDate } from '../../utils/plans/PlanUtility'
import AssetStatsUtility, { daysSince, displayStatus } from '../../utils/statistics/AssetStatisticsUtility'
import Badge from '../badges/Badge'

function Fact({ children, label, note }) {
    return (
        <div className="min-w-0">
            <dt className="text-xs font-medium text-text-secondary">{label}</dt>
            <dd className="m-0 mt-1 break-words text-sm font-medium text-text-primary">
                {children}
                {note && <span className="mt-1 block text-xs font-normal text-text-secondary">{note}</span>}
            </dd>
        </div>
    )
}

/** A date with no time, which is the same day in every time zone. */
const formatDay = (value) =>
    DateUtility.parseLocalDate(value).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })

const dayCount = (days) => (days === 0 ? 'Since Today' : `${days} ${days === 1 ? 'Day' : 'Days'}`)

/** What a truck's record says at a glance, as last saved: status and how long, plant, driver,
 *  verification with its button, and service. */
export default function MixerSummaryBand({
    canVerify,
    driverName,
    isVerified,
    mixer,
    onVerify,
    plantText,
    statusChangedAt
}) {
    const status = displayStatus(mixer)
    const days = mixer.status === 'Retired' ? null : daysSince(statusChangedAt)
    const isOverdue = mixer.status !== 'Retired' && AssetStatsUtility.isServiceOverdue(mixer.lastServiceDate)
    return (
        <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(136px,1fr))] gap-x-4 gap-y-4 rounded-card border border-border-light bg-bg-primary p-4">
            <Fact label="Status" note={days === null ? null : dayCount(days)}>
                <Badge size="md" tone={getStatusTone(status)}>
                    {status}
                </Badge>
            </Fact>
            <Fact label="Plant">{plantText}</Fact>
            <Fact label="Driver">{driverName || 'No Driver'}</Fact>
            <Fact
                label="Verification"
                note={mixer.updatedLast ? `Last on ${formatCentralDate(mixer.updatedLast)}` : 'Never Verified'}
            >
                <span className="flex items-center gap-2">
                    <i
                        className={`fas ${isVerified ? 'fa-check text-status-active' : 'fa-hourglass-half text-status-warning'} text-[12px]`}
                        aria-hidden="true"
                    />
                    {isVerified ? 'Verified' : 'Not Verified'}
                </span>
                {!isVerified && canVerify && (
                    <button type="button" className="btn-secondary mt-2" data-verify-trigger="true" onClick={onVerify}>
                        Verify
                    </button>
                )}
            </Fact>
            <Fact label="Last Service" note={isOverdue ? 'Overdue' : null}>
                {mixer.lastServiceDate ? formatDay(mixer.lastServiceDate) : 'Not Recorded'}
            </Fact>
        </dl>
    )
}
