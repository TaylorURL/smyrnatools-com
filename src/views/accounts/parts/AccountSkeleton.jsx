import React from 'react'

import { StatGroup } from '../../../components/layout/Panel'
import Skeleton from '../../../components/layout/Skeleton'

/** Shown until the account profile and sessions load. It copies the real layout's shape so
 *  nothing jumps when the content swaps in. */
export default function AccountSkeleton() {
    return (
        <div
            role="status"
            aria-busy="true"
            aria-live="polite"
            className="absolute inset-0 overflow-hidden bg-bg-secondary"
        >
            <span className="sr-only">Loading…</span>
            <div className="px-4 pt-4 md:px-6 md:pt-6">
                <div className="flex h-9 items-center gap-2">
                    <Skeleton className="mr-auto h-6 w-32 md:h-7" />
                    <Skeleton className="h-9 w-9 md:w-28" />
                    <Skeleton className="h-9 w-9 md:w-24" />
                </div>
                <div className="mt-2 flex h-9 items-center gap-6 border-b border-border-light md:mt-3">
                    {[1, 2, 3, 4].map((tab) => (
                        <Skeleton key={tab} className="h-4 w-16" />
                    ))}
                </div>
            </div>

            <div className="flex gap-6 px-4 md:px-6">
                <div className="hidden w-[180px] shrink-0 flex-col gap-px py-4 lg:flex">
                    <Skeleton className="mb-2 ml-2 h-4 w-20" />
                    {[1, 2].map((row) => (
                        <div key={row} className="flex h-9 items-center px-2">
                            <Skeleton className="h-4 w-24" />
                        </div>
                    ))}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-4 py-4">
                    <StatGroup>
                        {[1, 2, 3, 4, 5, 6].map((stat) => (
                            <div
                                key={stat}
                                className="flex flex-col gap-1 border-b border-r border-border-light px-4 py-3"
                            >
                                <Skeleton className="h-4 w-16" />
                                <Skeleton className="h-9 w-24" />
                                <Skeleton className="h-4 w-20" />
                            </div>
                        ))}
                    </StatGroup>
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        {[1, 2].map((card) => (
                            <div key={card} className="rounded-card border border-border-light bg-bg-primary">
                                <div className="flex h-11 items-center border-b border-border-light px-4">
                                    <Skeleton className="h-4 w-32" />
                                </div>
                                <div className="flex flex-col gap-4 p-4">
                                    {[1, 2, 3].map((row) => (
                                        <Skeleton key={row} className="h-9 w-full" />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
