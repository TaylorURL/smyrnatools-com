import React from 'react'

import { STAGE_FILL_CLS } from '../../constants/dispatch/DispatchStageConstants'
import { STAGES, YARD_LIMIT_MS } from '../../utils/dispatch/DispatchTimerUtility'

const ITEM_CLS = 'inline-flex items-center gap-1 whitespace-nowrap'

/** What each stage colour on the board means. `unknown` names the stages on the
 *  board for trucks whose place in the yard, or way on the road, is not known; the others stay out. */
export default function DispatchStageLegend({ unknown }) {
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 self-center text-[12px] text-text-secondary md:ml-auto">
            {STAGES.filter(([stage]) => !['yard', 'road'].includes(stage) || unknown.includes(stage)).map(
                ([stage, label]) => (
                    <span key={stage} className={ITEM_CLS}>
                        <span aria-hidden="true" className={`h-2 w-2 rounded-[2px] ${STAGE_FILL_CLS[stage]}`} />
                        {label}
                    </span>
                )
            )}
            <span
                className={`${ITEM_CLS} border-l border-border-medium pl-3 font-medium text-status-danger max-md:border-l-0 max-md:pl-0`}
            >
                <span aria-hidden="true" className="h-2 w-2 rounded-[2px] bg-status-danger" />
                Over {YARD_LIMIT_MS / 60000} Min
            </span>
        </div>
    )
}
