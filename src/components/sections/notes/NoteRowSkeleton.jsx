import React from 'react'

import Skeleton from '../../layout/Skeleton'

/** Stand-in for one `NoteRow`, at the same height. `lead` stands in for its mark on the left. */
export default function NoteRowSkeleton({ lead }) {
    return (
        <div className="flex items-start gap-3 border-b border-border-light px-6 py-3 last:border-b-0">
            {lead}
            <div className="min-w-0 flex-1">
                <div className="flex h-5 items-center gap-2">
                    <Skeleton className="h-3 w-28" />
                    <Skeleton className="h-3 w-12" />
                </div>
                <div className="mt-1 flex h-5 items-center">
                    <Skeleton className="h-3 w-4/5" />
                </div>
                <Skeleton className="mt-2 h-4 w-28" rounded="rounded-[3px]" />
            </div>
        </div>
    )
}
