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

/** The Live tab outside dispatch hours. */
export function ClosedNotice({ hoursText }) {
    return (
        <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 pt-3 sm:px-6 lg:px-8">
            <section className="flex flex-1 flex-col items-center justify-center gap-2 rounded-card border border-border-light bg-bg-primary p-6 text-center shadow-card">
                <i className="fas fa-moon text-[22px] text-text-tertiary" aria-hidden="true" />
                <h2 className="m-0 font-heading text-[18px] font-semibold text-text-primary">Closed</h2>
                <p className="m-0 text-sm text-text-secondary">{hoursText}</p>
            </section>
        </div>
    )
}
