/* eslint-disable react/forbid-dom-props */
import React, { useState } from 'react'

import { getStatusColor } from '../../constants/statuses/StatusPaletteConstants'
import { formatCentralDate } from '../../utils/plans/PlanUtility'
import StatusHistoryBar from '../histories/StatusHistoryBar'

function Fact({ action, children, className = '', label, note, noteTone = 'text-text-secondary' }) {
    return (
        <div
            className={`grid min-w-0 grid-cols-[1fr_auto] content-center items-center gap-x-3 border-b border-r border-solid border-border-light px-4 py-3 ${className}`}
        >
            <dt className="col-start-1 text-xs text-text-secondary">{label}</dt>
            <dd className="col-start-1 m-0 break-words text-[15px] font-semibold text-text-primary">{children}</dd>
            {note && <dd className={`col-start-1 m-0 text-xs tabular-nums ${noteTone}`}>{note}</dd>}
            {action && <dd className="col-start-2 row-span-3 row-start-1 m-0">{action}</dd>}
        </div>
    )
}

/** A mixer's number drawn as its board tag, edged in the colour of its status. */
export function MixerTitleTag({ tag }) {
    return (
        <span
            className="inline-block rounded-[4px] border border-l-[6px] border-solid border-border-medium bg-bg-primary px-3 py-1 font-mono tabular-nums"
            style={{ borderLeftColor: getStatusColor(tag.status === 'In Shop' ? tag.statusLabel : tag.status) }}
        >
            <span className="sr-only">Truck </span>
            {tag.number}
        </span>
    )
}

/** The top of a mixer's page: where it stands and for how long, who drives it, whether it is
 *  verified and what is open on it, over the line of statuses it has had. These are the saved
 *  values; the fields below may hold edits. */
export default function MixerSummaryBand({ mixer, onOpenIssues, onVerify, plant, tag }) {
    const [days, setDays] = useState(null)
    return (
        <section
            aria-label="Truck Summary"
            className="overflow-hidden rounded-card border border-solid border-border-light bg-bg-primary"
        >
            <dl className="-mr-px m-0 grid grid-cols-2 lg:grid-cols-[1fr_1fr_1.4fr_1.4fr_1.2fr]">
                <Fact label="Status" note={days ? `${days.toLocaleString()} Day${days === 1 ? '' : 's'}` : ''}>
                    {tag.statusLabel}
                </Fact>
                <Fact label="Plant" note={plant.name}>
                    {plant.code || 'None'}
                </Fact>
                <Fact
                    className="max-lg:col-span-2"
                    label="Driver"
                    note={tag.driverMissing ? 'Active Without a Driver' : ''}
                    noteTone="font-medium text-status-warning"
                >
                    {tag.driver || 'No Driver'}
                </Fact>
                <Fact
                    className="max-md:col-span-2"
                    label="Verification"
                    note={mixer.updatedLast ? `Last ${formatCentralDate(mixer.updatedLast)}` : ''}
                    action={
                        onVerify && (
                            <button
                                type="button"
                                onClick={onVerify}
                                data-verify-trigger="true"
                                className="btn-primary max-md:h-11"
                            >
                                Verify
                            </button>
                        )
                    }
                >
                    {tag.unverified ? 'Not Verified' : 'Verified'}
                </Fact>
                <Fact
                    className="max-md:col-span-2"
                    label="Open Issues"
                    note={tag.serviceOverdue ? 'Service Overdue' : ''}
                    noteTone="font-medium text-status-warning"
                    action={
                        <button
                            type="button"
                            onClick={onOpenIssues}
                            aria-label="View Open Issues"
                            className="btn-secondary max-md:h-11"
                        >
                            View
                        </button>
                    }
                >
                    {tag.issues}
                </Fact>
            </dl>
            <div className="px-4 py-3">
                <StatusHistoryBar
                    itemId={mixer.id}
                    itemType="mixer"
                    currentStatus={mixer.status}
                    createdAt={mixer.createdAt}
                    isTimeline
                    onCurrentDays={setDays}
                />
            </div>
        </section>
    )
}
