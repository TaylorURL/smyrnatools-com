import React from 'react'

import { Panel } from '../../../components/layout/Panel'
import Skeleton from '../../../components/layout/Skeleton'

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

/** The shaded strip a table's headings sit on. */
function Headings() {
    return <div className="box-content h-8 border-b border-border-light bg-bg-tertiary" />
}

/** Stands in for the alerts and fleet panels: three alerts and the "View more" row, then the
 *  headings, five asset types and the total. */
export function LeadSkeleton() {
    return (
        <>
            <span role="status" className="sr-only">
                Loading dashboard
            </span>
            <Panel title="Alerts" right={<Skeleton className="h-3 w-32" />} innerClassName="">
                <Rows count={4} heightClass="h-11" />
            </Panel>
            <Panel title="Fleet" right={<Skeleton className="h-3 w-32" />} innerClassName="">
                <Headings />
                <Rows count={6} heightClass="box-content h-9" />
            </Panel>
        </>
    )
}

/** Stands in for the people panel: operators beside managers. */
export function PeopleSkeleton() {
    return (
        <Panel title="People" right={<Skeleton className="h-3 w-32" />} innerClassName="[container-type:inline-size]">
            <div className="grid grid-cols-1 divide-y divide-border-light [@container(min-width:520px)]:grid-cols-2 [@container(min-width:520px)]:divide-x [@container(min-width:520px)]:divide-y-0">
                <div>
                    <Headings />
                    <Rows count={7} heightClass="box-content h-9" />
                </div>
                <div>
                    <Headings />
                    <Rows count={6} heightClass="box-content h-9" />
                </div>
            </div>
        </Panel>
    )
}
