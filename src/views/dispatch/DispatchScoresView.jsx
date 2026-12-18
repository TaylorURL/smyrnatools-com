import React from 'react'

import { BoardSkeleton } from '../../components/dispatch/DispatchBoardStates'
import DispatchColumnHead from '../../components/dispatch/DispatchColumnHead'

const PERIOD_LABELS = { month: '30 Days', today: 'Today', week: '7 Days' }

/** Joined buttons that pick how far back the yard scores reach. */
export function PeriodSwitch({ period, onChange }) {
    return (
        <div className="inline-flex overflow-hidden rounded-[4px] border border-border-medium divide-x divide-border-medium">
            {['today', 'week', 'month'].map((value) => (
                <button
                    key={value}
                    type="button"
                    aria-pressed={period === value}
                    onClick={() => onChange(value)}
                    className={`h-9 border-0 px-3 text-[13px] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                        period === value
                            ? 'bg-bg-tertiary font-medium text-text-primary'
                            : 'bg-bg-primary text-text-secondary hover:bg-bg-hover'
                    }`}
                >
                    {PERIOD_LABELS[value]}
                </button>
            ))}
        </div>
    )
}

/** Share of yard stays that left the clock within the limit, as a whole percent. */
export function scoreOf(row) {
    return row?.visits ? Math.round((100 * (row.visits - row.idle)) / row.visits) : null
}

export function scoreTone(score) {
    if (score === null) return { bar: 'bg-border-light', text: 'text-text-tertiary' }
    if (score >= 90) return { bar: 'bg-status-active', text: 'text-status-active' }
    if (score >= 75) return { bar: 'bg-status-warning', text: 'text-status-warning' }
    return { bar: 'bg-status-danger', text: 'text-status-danger' }
}

/** "14m" or "1h 05m". Time over the limit rounds up, so any stay past it shows. */
function minutesText(minutes, roundUp = false) {
    const value = Number(minutes) || 0
    const total = roundUp ? Math.ceil(value) : Math.round(value)
    if (total < 60) return `${total}m`
    return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, '0')}m`
}

function Stat({ label, value, tone }) {
    return (
        <span className="inline-flex items-baseline gap-2">
            <span
                key={value}
                className={`font-heading text-[20px] font-semibold leading-none tabular-nums animate-fade-in-fast motion-reduce:animate-none ${tone || 'text-text-primary'}`}
            >
                {value}
            </span>
            <span className="text-[12.5px] text-text-secondary">{label}</span>
        </span>
    )
}

/** How well each plant keeps trucks from sitting in its yard: of every stay on a yard clock, the
 *  share that left within `limit` minutes, with how many ran over and by how much. */
export default function DispatchScoresView({ plants, scores, isLoading, limit }) {
    const rows = plants.map((plant) => {
        const row = scores.get(plant.plant_code)
        return { plant, row, score: scoreOf(row) }
    })
    const ranked = rows
        .filter((r) => r.score !== null)
        .sort((a, b) => b.score - a.score || Number(a.row.over_minutes) - Number(b.row.over_minutes))
    const rankOf = new Map(ranked.map((r, i) => [r.plant.plant_code, i + 1]))

    const visits = rows.reduce((n, r) => n + (r.row?.visits || 0), 0)
    const idle = rows.reduce((n, r) => n + (r.row?.idle || 0), 0)
    const overMinutes = rows.reduce((n, r) => n + Number(r.row?.over_minutes || 0), 0)
    const fleetScore = visits ? Math.round((100 * (visits - idle)) / visits) : null
    const head = 'border-b border-border-light px-3 py-2 text-left text-[12px] font-medium text-text-tertiary'
    const cell = 'w-px whitespace-nowrap px-3 py-2 align-top text-[13px] tabular-nums'

    return (
        <>
            <div className="flex shrink-0 flex-wrap items-baseline gap-x-8 gap-y-1 px-4 pb-3 pt-3 sm:px-6 lg:px-8">
                <Stat
                    label={`Yard Stays Under ${limit} Minutes`}
                    value={fleetScore === null ? 'No Stays' : `${fleetScore}%`}
                    tone={scoreTone(fleetScore).text}
                />
                <Stat label="Yard Stays" value={visits} />
                <Stat label={`Over ${limit} Minutes`} value={idle} tone={idle ? 'text-status-danger' : undefined} />
                <Stat label={`Total Time Over ${limit} Minutes`} value={minutesText(overMinutes, true)} />
            </div>
            {isLoading ? (
                <BoardSkeleton />
            ) : (
                <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 sm:px-6 lg:px-8">
                    <section className="min-h-0 flex-1 overflow-auto rounded-card border border-border-light bg-bg-primary shadow-card animate-fade-in">
                        <table className="w-full border-collapse">
                            <thead className="sticky top-0 z-[1] bg-bg-primary">
                                <tr>
                                    <DispatchColumnHead
                                        className={`${head} w-px whitespace-nowrap pl-4`}
                                        label="Plant"
                                        note="The plant whose yard the trucks waited in."
                                    />
                                    <DispatchColumnHead
                                        className={`${head} w-px whitespace-nowrap`}
                                        label="Rank"
                                        note={`Where the plant places by the share of yard stays under ${limit} minutes.`}
                                    />
                                    <DispatchColumnHead
                                        className={head}
                                        label="Score"
                                        note={`The share of yard stays that ended in under ${limit} minutes.`}
                                    />
                                    <DispatchColumnHead
                                        className={`${head} w-px whitespace-nowrap text-right`}
                                        label="Yard Stays"
                                        note="Times a truck waited in the yard for a minute or more."
                                        alignRight
                                    />
                                    <DispatchColumnHead
                                        className={`${head} w-px whitespace-nowrap text-right`}
                                        label={`Over ${limit} Minutes`}
                                        note={`Yard stays that ran past ${limit} minutes.`}
                                        alignRight
                                    />
                                    <DispatchColumnHead
                                        className={`${head} w-px whitespace-nowrap text-right`}
                                        label="Average Stay"
                                        note="How long a yard stay lasted on average."
                                        alignRight
                                    />
                                    <DispatchColumnHead
                                        className={`${head} w-px whitespace-nowrap text-right`}
                                        label="Longest Stay"
                                        note="The longest any one truck waited in the yard."
                                        alignRight
                                    />
                                    <DispatchColumnHead
                                        className={`${head} w-px whitespace-nowrap pr-4 text-right`}
                                        label={`Total Time Over ${limit} Minutes`}
                                        note={`Minutes past ${limit}, added up across every long stay.`}
                                        alignRight
                                    />
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map(({ plant, row, score }) => {
                                    const tone = scoreTone(score)
                                    return (
                                        <tr
                                            key={plant.plant_code}
                                            className="border-b border-border-light animate-fade-in motion-reduce:animate-none last:border-b-0"
                                        >
                                            <td className={`${cell} pl-4`}>
                                                <span className="mr-2 font-mono text-[11.5px] text-text-tertiary">
                                                    {plant.plant_code}
                                                </span>
                                                <span className="font-heading text-[14.5px] font-semibold text-text-primary">
                                                    {plant.plant_name}
                                                </span>
                                            </td>
                                            <td className={`${cell} text-text-secondary`}>
                                                {rankOf.get(plant.plant_code) || ''}
                                            </td>
                                            <td className="px-3 py-2 align-top">
                                                {score === null ? (
                                                    <span className="text-[12.5px] text-text-tertiary">
                                                        No Yard Stays
                                                    </span>
                                                ) : (
                                                    <div className="flex items-center gap-4">
                                                        <span
                                                            className={`w-12 font-heading text-[18px] font-semibold tabular-nums ${tone.text}`}
                                                        >
                                                            {score}%
                                                        </span>
                                                        <div className="h-2 min-w-[80px] max-w-[420px] flex-1 overflow-hidden rounded-full bg-bg-tertiary">
                                                            <div
                                                                className={`h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none ${tone.bar}`}
                                                                // eslint-disable-next-line react/forbid-dom-props
                                                                style={{ width: `${score}%` }}
                                                            />
                                                        </div>
                                                    </div>
                                                )}
                                            </td>
                                            <td className={`${cell} text-right text-text-primary`}>
                                                {row?.visits || 0}
                                            </td>
                                            <td
                                                className={`${cell} text-right ${row?.idle ? 'font-medium text-status-danger' : 'text-text-primary'}`}
                                            >
                                                {row?.idle || 0}
                                            </td>
                                            <td className={`${cell} text-right text-text-primary`}>
                                                {row ? minutesText(row.avg_minutes) : ''}
                                            </td>
                                            <td className={`${cell} text-right text-text-primary`}>
                                                {row ? minutesText(row.longest_minutes) : ''}
                                            </td>
                                            <td className={`${cell} pr-4 text-right text-text-primary`}>
                                                {row ? minutesText(row.over_minutes, true) : ''}
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </section>
                </div>
            )}
        </>
    )
}
