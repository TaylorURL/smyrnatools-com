import React from 'react'

import Skeleton from '../../../components/layout/Skeleton'

/** Stands in for the yard board while it loads: its switches, then a grid of plants. */
export default function DashboardYardSkeleton() {
    return (
        <div className="flex flex-col gap-3" role="status">
            <span className="sr-only">Loading dashboard</span>
            <Skeleton className="h-9 w-full max-w-2xl" />
            <Skeleton className="h-9 w-full max-w-xl" />
            <div className="grid grid-cols-[repeat(auto-fill,minmax(208px,1fr))] overflow-hidden rounded-card border border-solid border-border-light bg-bg-primary max-md:grid-cols-1">
                {Array.from({ length: 24 }, (_, index) => (
                    <div
                        key={index}
                        className="flex h-32 flex-col gap-2 border-b border-r border-solid border-border-light p-3"
                    >
                        <Skeleton className="h-3 w-3/4" />
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="mt-1 h-12 w-full" />
                    </div>
                ))}
            </div>
        </div>
    )
}
