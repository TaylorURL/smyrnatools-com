/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'

/** Role-tier tile — one per band, ordered by weight desc. The colored
 *  swatch + count combo reads as a balance check at a glance. */
export function TierTile({ color, count, hint, label, total }) {
    const pct = total > 0 ? Math.round((count / total) * 100) : 0
    return (
        <div className="rounded-lg p-3 flex flex-col gap-1 bg-bg-secondary border border-border-light">
            <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
                <span className="text-[12px] font-medium text-text-tertiary truncate">{label}</span>
            </div>
            <div className="flex items-baseline gap-2">
                <span className="font-mono tabular-nums font-bold text-text-primary" style={{ fontSize: 22 }}>
                    {fmtInt(count)}
                </span>
                {total > 0 && <span className="text-[11px] text-text-tertiary">{pct}%</span>}
            </div>
            <div className="text-[10.5px] text-text-tertiary">{hint}</div>
        </div>
    )
}
