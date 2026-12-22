/* eslint-disable react/forbid-dom-props */
import React, { useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { PLAN_STATS_CHART_TOOLTIP_STYLE } from '../../../constants/plans/PlanStatisticsConstants'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'

const VALUE_AXIS_WIDTH = 40
const RIGHT_MARGIN = 8
const LINE_HEIGHT = 15
const NAME_GAP = 3
/** Widest line of a name written beside its bar. */
const SIDE_NAME_WIDTH = 112

/** Width a name needs at 12 px, with the gap to the next one. Digits and capitals are wider than small letters. */
const widthOf = (text) =>
    [...text].reduce(
        (sum, char) => sum + (/[A-Z]/.test(char) ? 7.5 : /\d/.test(char) ? 7.2 : char === ' ' ? 3 : 6.3),
        NAME_GAP
    )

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

function CategoryTick({ beside, payload, room, x, y }) {
    const lines = wrapName(String(payload.value), room)
    const firstLine = beside ? 4 - ((lines.length - 1) * LINE_HEIGHT) / 2 : 10
    return (
        <text x={x} y={y} textAnchor={beside ? 'end' : 'middle'} fontSize={12} fill="var(--text-secondary)">
            {lines.map((line, index) => (
                <tspan key={index} x={x} dy={index ? LINE_HEIGHT : firstLine}>
                    {line}
                </tspan>
            ))}
        </text>
    )
}

/** Bar chart for bucketed counts. `xKey` and `valueKey` name the label and count fields; the value
 *  is always shown as a number of assets. Every bar and name is in view: names wrap under upright
 *  bars, and where the card is too narrow for that the bars lie down with the names beside them. */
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
    const longestPart = Math.max(...names.flatMap(partsOf).map((part) => widthOf(part.trimEnd())))
    const slot = (width - VALUE_AXIS_WIDTH - RIGHT_MARGIN) / names.length
    const beside = width > 0 && longestPart > slot
    const room = beside ? Math.max(longestPart, SIDE_NAME_WIDTH) : slot
    const lines = names.map((name) => wrapName(name, room))
    const nameLines = Math.max(...lines.map((parts) => parts.length))
    const nameAxis = {
        dataKey: xKey,
        interval: 0,
        stroke: 'var(--border-medium)',
        tick: <CategoryTick beside={beside} room={room} />,
        tickLine: false
    }
    const valueAxis = {
        allowDecimals: false,
        axisLine: false,
        tick: { fill: 'var(--text-secondary)', fontSize: 12 },
        tickFormatter: fmtInt,
        tickLine: false
    }
    return (
        <div
            className="h-[220px] text-accent [html.dark_&]:text-accent-hover"
            style={beside ? { height: Math.max(220, names.length * (nameLines * LINE_HEIGHT + 12) + 40) } : undefined}
        >
            <ResponsiveContainer width="100%" height="100%" onResize={setWidth}>
                <BarChart
                    key={beside ? 'beside' : 'below'}
                    data={data}
                    layout={beside ? 'vertical' : 'horizontal'}
                    margin={{ bottom: 0, left: 0, right: beside ? 16 : RIGHT_MARGIN, top: beside ? 0 : 12 }}
                >
                    <CartesianGrid stroke="var(--border-light)" horizontal={!beside} vertical={beside} />
                    {beside ? (
                        <XAxis type="number" {...valueAxis} />
                    ) : (
                        <XAxis {...nameAxis} height={nameLines * LINE_HEIGHT + 12} />
                    )}
                    {beside ? (
                        <YAxis type="category" {...nameAxis} width={Math.max(...lines.flat().map(widthOf)) + 8} />
                    ) : (
                        <YAxis {...valueAxis} width={VALUE_AXIS_WIDTH} />
                    )}
                    <Tooltip
                        contentStyle={PLAN_STATS_CHART_TOOLTIP_STYLE}
                        cursor={{ fill: 'var(--bg-hover)' }}
                        formatter={(value) => [fmtInt(value), 'Assets']}
                        itemStyle={{ color: 'var(--text-primary)' }}
                    />
                    <Bar
                        dataKey={valueKey}
                        fill="currentColor"
                        maxBarSize={beside ? 16 : 48}
                        name="Assets"
                        radius={beside ? [0, 4, 4, 0] : [4, 4, 0, 0]}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    )
}
