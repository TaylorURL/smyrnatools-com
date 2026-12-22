/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { MAX_STAR_RATING } from '../../constants/histories/HistoryConstants'
import { DateUtility } from '../../utils/dates/DateUtility'
import { starLabel } from '../../utils/statistics/PersonStatisticsUtility'
import TimelineItem, { Timeline, TimelineSectionTitle } from '../histories/TimelineItem'
import EmptyState from '../layout/EmptyState'
import StatCard from '../statistics/StatCard'
import StatCardGrid from '../statistics/StatCardGrid'
import StarRating from './StarRating'

const RATING_VALUES = [5, 4, 3, 2, 1]
/** Past this many ratings the dots would touch, so they show only under the pointer. */
const MAX_DOTS = 30

/** Distance from the top of the plot, in percent: 5 stars at the top edge, 1 at the bottom. */
const toY = (rating) => ((MAX_STAR_RATING - rating) / (MAX_STAR_RATING - 1)) * 100

/** Ratings placed by date. The line is stepped because a rating holds until the next one. */
function RatingPlot({ data, title }) {
    const start = data[0].date.getTime()
    const span = data[data.length - 1].date.getTime() - start
    const points = data.map((point) => ({
        ...point,
        x: span ? ((point.date.getTime() - start) / span) * 100 : 0,
        y: toY(point.rating)
    }))
    const line = points.map(({ x, y }, index) => (index ? `H${x}V${y}` : `M${x} ${y}`)).join('')
    return (
        <div className="rounded-card border border-border-light bg-bg-primary p-4">
            <div className="flex gap-3 py-2 pr-2">
                <div className="relative w-12 shrink-0 text-right text-[12px] text-text-secondary" aria-hidden="true">
                    {RATING_VALUES.map((rating) => (
                        <span
                            key={rating}
                            className="absolute right-0 -translate-y-1/2 whitespace-nowrap"
                            style={{ top: `${toY(rating)}%` }}
                        >
                            {starLabel(rating)}
                        </span>
                    ))}
                </div>
                <div className="relative h-[200px] min-w-0 flex-1" role="img" aria-label={`${title} rating chart`}>
                    {RATING_VALUES.map((rating) => (
                        <div
                            key={rating}
                            className="absolute inset-x-0 border-t border-border-light"
                            style={{ top: `${toY(rating)}%` }}
                        />
                    ))}
                    <svg
                        className="absolute inset-0 h-full w-full overflow-visible"
                        viewBox="0 0 100 100"
                        preserveAspectRatio="none"
                    >
                        <path
                            d={line}
                            className="fill-none stroke-accent [html.dark_&]:stroke-accent-hover"
                            strokeWidth="2"
                            vectorEffect="non-scaling-stroke"
                        />
                    </svg>
                    {points.map((point, index) => (
                        <div
                            key={index}
                            className="group absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center hover:z-10"
                            style={{ left: `${point.x}%`, top: `${point.y}%` }}
                        >
                            <span
                                className={`h-2 w-2 rounded-full bg-accent [html.dark_&]:bg-accent-hover ring-2 ring-bg-primary ${data.length > MAX_DOTS ? 'opacity-0 group-hover:opacity-100' : ''}`}
                            />
                            <span
                                className={`pointer-events-none absolute bottom-full whitespace-nowrap rounded-[4px] bg-text-primary px-2 py-1 text-xs text-bg-primary opacity-0 transition-opacity delay-[80ms] duration-150 group-hover:opacity-100 motion-reduce:transition-none ${point.x > 50 ? 'right-0' : 'left-0'}`}
                            >
                                {starLabel(point.rating)} · {DateUtility.formatDate(point.timestamp)}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="flex justify-between gap-4 pl-[60px] pr-2 pt-2 text-[12px] text-text-secondary">
                <span>{DateUtility.formatDate(data[0].timestamp)}</span>
                <span className="text-right">{DateUtility.formatDate(data[data.length - 1].timestamp)}</span>
            </div>
        </div>
    )
}

/** Star ratings over time: average, total and current, the chart, then each rating with its date.
 *  One rating makes no line, so it gets no chart. */
export default function RatingChart({ data, title, emptyTitle, emptySubtitle }) {
    if (!data?.length) {
        return (
            <EmptyState icon="fa-star" title={emptyTitle}>
                {emptySubtitle}
            </EmptyState>
        )
    }
    const averageRating = (data.reduce((sum, point) => sum + point.rating, 0) / data.length).toFixed(1)
    return (
        <div className="flex flex-col gap-6">
            <StatCardGrid>
                <StatCard label="Average Rating" value={`${averageRating} Stars`} />
                <StatCard label="Total Ratings" value={data.length} />
                <StatCard label="Current Rating" value={starLabel(data[data.length - 1].rating)} />
            </StatCardGrid>
            <section className="flex flex-col gap-3">
                <TimelineSectionTitle title={title} />
                {data.length > 1 && <RatingPlot data={data} title={title} />}
                <Timeline>
                    {data
                        .slice()
                        .reverse()
                        .map((point, index) => (
                            <TimelineItem
                                key={index}
                                date={DateUtility.formatDate(point.timestamp)}
                                isCurrent={index === 0}
                                label={
                                    <>
                                        <StarRating value={point.rating} size="xs" tone="warning" />
                                        {starLabel(point.rating)}
                                    </>
                                }
                            />
                        ))}
                </Timeline>
            </section>
        </div>
    )
}
