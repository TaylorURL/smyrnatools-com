import React from 'react'

import { getStatusTone } from '../../constants/statuses/StatusPaletteConstants'
import { getStatusDays } from '../../utils/assets/AssetStatusUtility'
import { getMixerStatus } from '../../utils/mixers/MixerGroupUtility'
import { formatCentralDate } from '../../utils/plans/PlanUtility'
import Badge from '../badges/Badge'

const ON_NAVY =
    'inline-flex h-9 cursor-pointer items-center gap-2 rounded-[4px] border-none font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white'

function Fact({ children, className = '', label }) {
    return (
        <div className={`min-w-0 md:border-l md:border-white/20 md:pl-4 ${className}`}>
            <dt className="text-[12px] text-white/80">{label}</dt>
            <dd className="m-0 flex min-h-9 min-w-0 items-center gap-x-2 max-md:flex-wrap text-[15px] font-semibold text-white">
                {children}
            </dd>
        </div>
    )
}

/** The saved state of a mixer, for the navy band at the top of its record. `mixer` needs
 *  `statusChangedAt` for the days in status to show. */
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
    const days = getStatusDays(mixer)
    return (
        <dl className="m-0 grid min-w-0 flex-1 basis-full grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-3 xl:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto_auto] min-[1400px]:basis-0">
            <Fact label="Status" className="max-md:col-span-2">
                <Badge tone={getStatusTone(status)}>{status || 'Not Set'}</Badge>
                {days && (
                    <span className="whitespace-nowrap tabular-nums">
                        {days === 1 ? '1 Day' : `${days.toLocaleString()} Days`}
                    </span>
                )}
            </Fact>
            <Fact label="Plant" className="max-md:col-span-2">
                <span className="min-w-0 break-words leading-tight">{plantText}</span>
            </Fact>
            <Fact label="Driver">
                <span className="min-w-0 break-words leading-tight">{driverName || 'No Driver'}</span>
            </Fact>
            <Fact label="Open Issues">
                <button
                    type="button"
                    onClick={onOpenIssues}
                    className={`${ON_NAVY} -ml-2 bg-transparent px-2 text-[15px] text-white hover:bg-white/10`}
                >
                    <i className="fas fa-wrench text-[12px]" aria-hidden="true" />
                    {openIssues > 0 ? `${openIssues} Open` : 'None'}
                </button>
            </Fact>
            <Fact label="Verified" className="max-xl:col-span-2">
                <i
                    className={`fas text-[14px] ${isVerified ? 'fa-circle-check' : 'fa-circle-exclamation'}`}
                    aria-hidden="true"
                />
                <span className="whitespace-nowrap">{isVerified ? 'This Week' : 'Not This Week'}</span>
                <span className="whitespace-nowrap text-[13px] font-normal text-white/80">
                    {mixer.updatedLast ? `Last ${formatCentralDate(mixer.updatedLast)}` : 'Never'}
                </span>
                {canVerify && !isVerified && (
                    <button
                        type="button"
                        onClick={onVerify}
                        data-verify-trigger="true"
                        className={`${ON_NAVY} ml-1 bg-[color:var(--srm-navy-tab)] px-4 text-[13px] text-[color:var(--srm-navy-ink)] max-md:ml-auto`}
                    >
                        Verify
                    </button>
                )}
            </Fact>
        </dl>
    )
}
