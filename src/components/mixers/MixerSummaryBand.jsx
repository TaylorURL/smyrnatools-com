import React from 'react'

import { getStatusTone } from '../../constants/statuses/StatusPaletteConstants'
import { getMixerStatus, getMixerStatusDays } from '../../utils/mixers/MixerGroupUtility'
import { formatCentralDate } from '../../utils/plans/PlanUtility'
import Badge from '../badges/Badge'

function Fact({ children, className = '', label }) {
    return (
        <div className={`min-w-0 border-border-light px-4 py-3 ${className}`}>
            <dt className="text-[12px] text-text-secondary">{label}</dt>
            <dd className="m-0 flex min-h-9 flex-wrap items-center gap-x-3 text-[14px] font-medium text-text-primary">
                {children}
            </dd>
        </div>
    )
}

/** The saved state of a mixer at the top of its record, with Verify and its open issues to hand. */
export default function MixerSummaryBand({
    canVerify,
    driverName,
    isVerified,
    mixer,
    onOpenIssues,
    onVerify,
    openIssues,
    plantText
}) {
    const status = getMixerStatus(mixer)
    const days = getMixerStatusDays(mixer)
    return (
        <dl className="m-0 grid grid-cols-2 rounded-card border border-border-light bg-bg-primary md:grid-cols-3 xl:grid-cols-[repeat(4,1fr)_auto]">
            <Fact label="Status" className="border-b border-r xl:border-b-0">
                <Badge tone={getStatusTone(status)}>{status || 'Not Set'}</Badge>
                {days && (
                    <span className="font-normal tabular-nums text-text-secondary">
                        {days === 1 ? '1 Day' : `${days.toLocaleString()} Days`}
                    </span>
                )}
            </Fact>
            <Fact label="Open Issues" className="border-b md:border-r xl:order-3 xl:border-b-0">
                <button
                    type="button"
                    onClick={onOpenIssues}
                    className={`-ml-2 inline-flex h-9 cursor-pointer items-center gap-2 rounded-[4px] border-none bg-transparent px-2 text-[14px] font-medium transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${openIssues > 0 ? 'text-status-danger' : 'text-text-primary'}`}
                >
                    <i className="fas fa-wrench text-[12px]" aria-hidden="true" />
                    {openIssues > 0 ? `${openIssues} Open` : 'None'}
                </button>
            </Fact>
            <Fact label="Plant" className="border-b max-md:border-r xl:order-1 xl:border-b-0 xl:border-r">
                <span className="truncate">{plantText}</span>
            </Fact>
            <Fact label="Driver" className="border-b md:border-b-0 md:border-r xl:order-2">
                <span className="truncate">{driverName || 'No Driver'}</span>
            </Fact>
            <Fact label="Verified" className="col-span-2 xl:order-4 xl:col-span-1">
                <span className="inline-flex items-center gap-2">
                    <i
                        className={`fas text-[14px] ${isVerified ? 'fa-circle-check text-status-active' : 'fa-circle-exclamation text-status-warning'}`}
                        aria-hidden="true"
                    />
                    {isVerified ? 'This Week' : 'Not This Week'}
                </span>
                <span className="font-normal text-text-secondary">
                    {mixer.updatedLast ? `Last ${formatCentralDate(mixer.updatedLast)}` : 'Never'}
                </span>
                {canVerify && !isVerified && (
                    <button
                        type="button"
                        onClick={onVerify}
                        data-verify-trigger="true"
                        className="btn-primary max-md:ml-auto"
                    >
                        Verify
                    </button>
                )}
            </Fact>
        </dl>
    )
}
