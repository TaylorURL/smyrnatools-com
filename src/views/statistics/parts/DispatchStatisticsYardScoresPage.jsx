/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { Panel } from '../../../components/layout/Panel'
import { yardMinutes, yardScoreTone } from '../../../utils/dispatch/DispatchScoreUtility'
import { fmtInt } from '../../../utils/plans/PlanStatisticsFormatUtility'
import { AssetStatisticsEmpty } from './AssetStatisticsEmpty'
import { BarList, PLANT_COLUMN, TablePanel } from './StatisticsPanels'

const NONE = '\u2013'

function scorecardColumns(limit) {
    return [
        PLANT_COLUMN,
        {
            kind: 'quiet',
            label: 'Rank',
            title: `Where the plant places by the share of yard stays under ${limit} minutes.`,
            value: (row) => row.rank ?? NONE
        },
        {
            kind: 'total',
            label: 'Score',
            title: `The share of yard stays that ended in under ${limit} minutes.`,
            value: ({ score }) => (
                <span style={{ color: yardScoreTone(score) }}>{score === null ? NONE : `${score}%`}</span>
            )
        },
        {
            kind: 'number',
            label: 'Yard Stays',
            title: 'Times a truck waited in the yard for a minute or more.',
            value: (row) => fmtInt(row.visits)
        },
        {
            kind: 'number',
            label: `Over ${limit} Minutes`,
            title: `Yard stays that ran past ${limit} minutes.`,
            value: ({ over }) => <span className={over ? 'font-medium text-status-danger' : ''}>{fmtInt(over)}</span>
        },
        {
            kind: 'number',
            label: 'Average Stay',
            title: 'How long a yard stay lasted on average.',
            value: (row) => (row.visits ? yardMinutes(row.average) : NONE)
        },
        {
            kind: 'number',
            label: 'Longest Stay',
            title: 'The longest any one truck waited in the yard.',
            value: (row) => (row.visits ? yardMinutes(row.longest) : NONE)
        }
    ]
}

/** Yard Scores: how well each plant keeps trucks from sitting in its yard. Of every stay on a yard clock, the
 *  share that left within `limit` minutes, ranked, then a scorecard in plant order. */
export function DispatchStatisticsYardScoresPage({ limit, rows }) {
    const ranked = rows.filter((row) => row.rank).sort((a, b) => a.rank - b.rank)
    return (
        <div className="flex flex-col gap-4">
            <Panel
                title={`Yard Stays Under ${limit} Minutes by Plant`}
                right={<span className="text-[12px] text-text-secondary">Best first, with yard stays</span>}
            >
                {ranked.length ? (
                    <BarList
                        max={100}
                        rows={ranked.map(({ code, name, score, visits }) => ({
                            code,
                            count: score,
                            name: name === code ? '' : name,
                            note: fmtInt(visits),
                            value: `${score}%`
                        }))}
                    />
                ) : (
                    <AssetStatisticsEmpty message="No yard stays in this period." />
                )}
            </Panel>

            <TablePanel
                title="Per-Plant Scorecard"
                note={`Showing ${rows.length} ${rows.length === 1 ? 'plant' : 'plants'}`}
                columns={scorecardColumns(limit)}
                empty="No plants in scope."
                fitsFrom={896}
                rows={rows}
            />
        </div>
    )
}
