import React from 'react'

import { Panel, StatGroup } from '../../../components/layout/Panel'
import Skeleton from '../../../components/layout/Skeleton'

const five = [0, 1, 2, 3, 4]

/** Loading page for asset and people statistics, block for block where the real one draws them. */
export function StatisticsSkeleton() {
    return (
        <div
            role="status"
            aria-busy="true"
            aria-live="polite"
            className="min-h-0 flex-1 animate-fade-in-fast overflow-y-auto motion-reduce:animate-none"
        >
            <span className="sr-only">Loading…</span>
            <div className="flex flex-col gap-5 px-4 py-5 md:px-6">
                <Skeleton className="h-9 w-full max-w-[640px]" />
                <StatGroup>
                    {five.map((cell) => (
                        <div
                            key={cell}
                            className="flex h-[104px] flex-col justify-between border-b border-r border-border-light px-4 py-4"
                        >
                            <Skeleton className="h-3 w-3/5" rounded="rounded-[3px]" />
                            <Skeleton className="h-7 w-2/5" rounded="rounded-[3px]" />
                            <Skeleton className="h-3 w-1/2" rounded="rounded-[3px]" />
                        </div>
                    ))}
                </StatGroup>
                <div className="flex items-start gap-6">
                    <div className="hidden w-[200px] shrink-0 flex-col gap-1 md:flex">
                        {five.map((row) => (
                            <Skeleton key={row} className="h-9" />
                        ))}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-4">
                        <Skeleton className="h-12 w-60" />
                        <Panel>
                            <Skeleton className="h-[220px]" />
                        </Panel>
                    </div>
                </div>
            </div>
        </div>
    )
}
