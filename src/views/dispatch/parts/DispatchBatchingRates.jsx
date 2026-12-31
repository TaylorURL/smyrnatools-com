import React from 'react'

import { batchingScore } from '../../../utils/dispatch/DispatchTimerUtility'

const METRICS = [
    ['preLoaded', 'Pre-Loading', 'ticketed before the truck pulled under the plant'],
    ['fastBatched', 'Fast Batching', 'ticketed before the truck ahead finished loading']
]

/** How often a plant pre-loaded and fast batched today, each as a share of the loads that could be told. */
export default function DispatchBatchingRates({ batching }) {
    return (
        <dl className="grid grid-cols-[auto_2rem] gap-x-2 text-[12px] leading-[18px] text-text-secondary">
            {METRICS.map(([key, label, meaning]) => {
                const score = batchingScore(batching?.[key])
                return (
                    <div
                        key={key}
                        className="contents"
                        title={
                            score
                                ? `${score.yes} of ${score.loads} loads ${meaning}`
                                : 'Not enough loads with times yet'
                        }
                    >
                        <dt className="whitespace-nowrap">{label}</dt>
                        <dd className="text-right font-semibold tabular-nums text-text-primary">
                            {score ? `${score.percent}%` : '\u2013'}
                        </dd>
                    </div>
                )
            })}
        </dl>
    )
}
