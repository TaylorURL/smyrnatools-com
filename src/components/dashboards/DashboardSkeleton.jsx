import React from 'react'

import { Panel } from '../layout/Panel'
import Skeleton from '../layout/Skeleton'

/** Placeholder rows, a bar at each end, as tall as the rows that replace them. */
function Rows({ count, heightClass }) {
    return Array.from({ length: count }, (_, index) => (
        <div
            key={index}
            className={`flex items-center justify-between gap-4 border-b border-border-light px-4 last:border-b-0 ${heightClass}`}
        >
            <Skeleton className="h-3 w-2/5" />
            <Skeleton className="h-3 w-12" />
        </div>
    ))
}

/** Stands in for the line of totals. */
export function TotalsSkeleton() {
    return (
        <div className="flex h-9 items-center">
            <span role="status" className="sr-only">
                Loading dashboard
            </span>
            <Skeleton className="h-3 w-full max-w-2xl" />
        </div>
    )
}

/** Stands in for the queue: the filters, then two jobs of five rows. */
export function WorkQueueSkeleton() {
    return (
        <div className="overflow-hidden rounded-card border border-border-light bg-bg-primary">
            {[0, 1].map((group) => (
                <div key={group}>
                    <div className="h-12 border-y border-border-light bg-bg-secondary" />
                    <Rows count={5} heightClass="h-11" />
                </div>
            ))}
        </div>
    )
}

export function PlantIndexSkeleton() {
    return (
        <Panel title="Plants" right={<Skeleton className="h-3 w-32" />} innerClassName="">
            <Rows count={12} heightClass="h-9" />
        </Panel>
    )
}
