/* eslint-disable react/forbid-dom-props */
import React from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { PLAN_STATS_CHART_TOOLTIP_STYLE } from '../../../utils/plans/PlanStatisticsUtility'

/** Bar chart for bucketed counts. `xKey` and `valueKey` name the label and count fields; the value
 *  is always shown as a number of assets. */
export function CategoricalBarChart({ accent, data, height = 220, valueKey = 'count', xKey = 'label' }) {
    if (!data?.length) {
        return (
            <div className="flex items-center justify-center py-8 text-[12px] text-text-tertiary">
                No data to chart.
            </div>
        )
    }
    return (
        <div style={{ height }}>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ bottom: 4, left: 0, right: 8, top: 12 }}>
                    <CartesianGrid stroke="var(--border-light)" strokeDasharray="3 3" />
                    <XAxis dataKey={xKey} stroke="var(--text-tertiary)" tick={{ fontSize: 11 }} />
                    <YAxis stroke="var(--text-tertiary)" tick={{ fontSize: 11 }} width={36} tickFormatter={fmtInt} />
                    <Tooltip
                        contentStyle={PLAN_STATS_CHART_TOOLTIP_STYLE}
                        cursor={{ fill: `${accent}10` }}
                        formatter={(value) => [fmtInt(value), 'Assets']}
                    />
                    <Bar dataKey={valueKey} name="Assets" fill={accent} radius={[3, 3, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    )
}
