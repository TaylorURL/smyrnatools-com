import React from 'react'

import Skeleton, { SkeletonStack } from '../layout/Skeleton'

/** The board's card while it first loads: rows shaped like plant rows. */
export function BoardSkeleton() {
    return (
        <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 sm:px-6 lg:px-8">
            <section className="rounded-card border border-border-light bg-bg-primary p-4 shadow-card">
                <SkeletonStack count={8} gapClassName="gap-4">
                    {(index) => (
                        <div className="flex items-center gap-4">
                            <Skeleton className="h-8 w-40" />
                            <Skeleton
                                className={`h-8 ${index % 3 === 0 ? 'w-64' : index % 3 === 1 ? 'w-40' : 'w-24'}`}
                            />
                            <div className="flex-1" />
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-4 w-28" />
                        </div>
                    )}
                </SkeletonStack>
            </section>
        </div>
    )
}
