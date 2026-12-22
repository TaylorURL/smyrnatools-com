/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'

/** Role-tier tile — one per band, ordered by weight desc. The colored
 *  swatch + count combo reads as a balance check at a glance. */
export function TierTile({ color, count, hint, label, total }) {
    const pct = total > 0 ? Math.round((count / total) * 100) : 0
    return (
        <div className="flex flex-col gap-1 rounded-card border bg-bg-primary p-4 border-border-light">
            <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full shrink-0" style={{ background: color }} />
                <span className="text-[12px] font-medium text-text-secondary">{label}</span>
            </div>
            <div className="flex items-baseline gap-2">
                <span className="font-heading text-[20px] font-semibold tabular-nums text-text-primary">
                    {fmtInt(count)}
                </span>
                {total > 0 && <span className="text-[12px] text-text-secondary">{pct}%</span>}
            </div>
            <div className="text-[12px] text-text-secondary">{hint}</div>
        </div>
    )
}
