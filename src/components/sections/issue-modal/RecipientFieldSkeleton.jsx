import React from 'react'

import Skeleton, { SkeletonStack } from '../../layout/Skeleton'

/** Stand-in for the recipient field while the team list loads. */
export function RecipientFieldSkeleton() {
    return (
        <SkeletonStack count={1} gapClassName="gap-0">
            {() => <Skeleton className="h-9 w-full" rounded="rounded-[4px]" />}
        </SkeletonStack>
    )
}
