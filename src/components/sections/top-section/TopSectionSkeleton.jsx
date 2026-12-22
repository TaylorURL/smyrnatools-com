import React from 'react'

import Skeleton from '../../layout/Skeleton'

/** Loading placeholder with the real toolbar's rows and 36px controls, so nothing moves when the
 *  data arrives. */
const TopSectionSkeleton = ({ hasSummaryRow, isMobile }) => (
    <div className="flex flex-col gap-3">
        {hasSummaryRow && (
            <div className="flex h-9 items-center">
                <Skeleton className="h-5 w-64" rounded="rounded-[3px]" />
            </div>
        )}
        <div className="flex items-center gap-2">
            <Skeleton className="h-9 max-w-xl flex-1" rounded="rounded-[4px]" />
            {isMobile ? (
                <Skeleton className="h-9 w-9" rounded="rounded-[4px]" />
            ) : (
                <div className="ml-auto flex items-center gap-2">
                    <Skeleton className="h-9 w-[72px]" rounded="rounded-[4px]" />
                    <Skeleton className="h-9 w-[140px]" rounded="rounded-[4px]" />
                    <Skeleton className="h-9 w-[140px]" rounded="rounded-[4px]" />
                </div>
            )}
        </div>
    </div>
)

export default TopSectionSkeleton
