/* eslint-disable react/forbid-dom-props */
import React, { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { PLAN_STATS_CHART_TOOLTIP_STYLE } from '../../../constants/plans/PlanStatisticsConstants'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'

const Y_AXIS_WIDTH = 40
const RIGHT_MARGIN = 8
const LINE_HEIGHT = 15
/** Average width of a 12 px character, and the gap kept between two names. */
const CHARACTER_WIDTH = 6.3
const NAME_GAP = 6

const widthOf = (text) => text.length * CHARACTER_WIDTH + NAME_GAP

/** The parts of a name that a line may end after: a space or an en dash, kept with the part. */
const partsOf = (name) => name.match(/[^ –]*(?:– *| +|$)/g).filter(Boolean)

/** Splits a name at its spaces and dashes into lines that fit `width`. */
const wrapName = (name, width) =>
    partsOf(name)
        .reduce((lines, part) => {
            const joined = lines.length ? `${lines.at(-1)}${part}` : part
            const fits = lines.length && widthOf(joined.trimEnd()) <= width
            return fits ? [...lines.slice(0, -1), joined] : [...lines, part]
        }, [])
        .map((line) => line.trimEnd())

function CategoryTick({ payload, slot, x, y }) {
    return (
        <text x={x} y={y} textAnchor="middle" fontSize={12} fill="var(--text-secondary)">
            {wrapName(String(payload.value), slot).map((line, index) => (
                <tspan key={line} x={x} dy={index ? LINE_HEIGHT : 10}>
                    {line}
                </tspan>
            ))}
        </text>
    )
}

/** Bar chart for bucketed counts. `xKey` and `valueKey` name the label and count fields; the value
 *  is always shown as a number of assets. Every name is drawn in full: names wrap, and a chart with
 *  more of them than fit scrolls sideways inside its card. */
export function CategoricalBarChart({ data, valueKey = 'count', xKey = 'label' }) {
    const [width, setWidth] = useState(0)
    if (!data?.length) {
        return (
            <div className="flex items-center justify-center py-8 text-[13px] text-text-secondary">
                No data to chart.
            </div>
        )
    }
    const names = data.map((row) => String(row[xKey]))
    const smallestSlot = Math.ceil(Math.max(...names.flatMap(partsOf).map((part) => widthOf(part.trimEnd()))))
    const slot = Math.max(smallestSlot, (width - Y_AXIS_WIDTH - RIGHT_MARGIN) / names.length)
    const nameLines = Math.max(...names.map((name) => wrapName(name, slot).length))
    return (
        <div className="overflow-x-auto overflow-y-hidden">
            <div
                className="h-[220px] text-accent [html.dark_&]:text-accent-hover"
                style={{ minWidth: smallestSlot * names.length + Y_AXIS_WIDTH + RIGHT_MARGIN }}
            >
                <ResponsiveContainer width="100%" height="100%" onResize={setWidth}>
                    <BarChart data={data} margin={{ bottom: 0, left: 0, right: RIGHT_MARGIN, top: 12 }}>
                        <CartesianGrid stroke="var(--border-light)" vertical={false} />
                        <XAxis
                            dataKey={xKey}
                            height={nameLines * LINE_HEIGHT + 12}
                            interval={0}
                            stroke="var(--border-medium)"
                            tick={<CategoryTick slot={slot} />}
                            tickLine={false}
                        />
                        <YAxis
                            allowDecimals={false}
                            axisLine={false}
                            tick={{ fill: 'var(--text-secondary)', fontSize: 12 }}
                            tickFormatter={fmtInt}
                            tickLine={false}
                            width={Y_AXIS_WIDTH}
                        />
                        <Tooltip
                            contentStyle={PLAN_STATS_CHART_TOOLTIP_STYLE}
                            cursor={{ fill: 'var(--bg-hover)' }}
                            formatter={(value) => [fmtInt(value), 'Assets']}
                            itemStyle={{ color: 'var(--text-primary)' }}
                        />
                        <Bar
                            dataKey={valueKey}
                            fill="currentColor"
                            maxBarSize={48}
                            name="Assets"
                            radius={[4, 4, 0, 0]}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}
