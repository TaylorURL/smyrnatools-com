import React from 'react'

import Skeleton, { SkeletonStack } from '../../../components/layout/Skeleton'

const SKELETON_ROLE_COUNT = 6

/** Shown until the roles load, with the real page's header, toolbar and row heights. */
const RolesLoadingSkeleton = () => (
    <div className="min-h-screen bg-bg-secondary px-4 pt-4 supports-[height:1dvh]:min-h-[100dvh] md:px-6 md:pt-6">
        <div className="flex h-9 items-center justify-between">
            <Skeleton className="h-6 w-48 md:h-7 md:w-64" />
            <Skeleton className="h-9 w-24" />
        </div>
        <div className="flex flex-col gap-3 py-4">
            <div className="flex h-9 items-center">
                <Skeleton className="h-5 w-64" />
            </div>
            <Skeleton className="h-9 max-w-xl" />
        </div>
        <div className="overflow-hidden rounded-card border border-border-light bg-bg-primary">
            <SkeletonStack count={SKELETON_ROLE_COUNT} gapClassName="gap-0">
                <div className="-mb-px flex flex-col gap-x-4 gap-y-2 border-b border-border-light px-4 py-3 md:h-12 md:flex-row md:items-center">
                    <Skeleton className="mr-auto h-5 w-40" />
                    <Skeleton className="h-4 w-56" />
                </div>
            </SkeletonStack>
        </div>
    </div>
)

export default RolesLoadingSkeleton
