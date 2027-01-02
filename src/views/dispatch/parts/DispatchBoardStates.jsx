import React from 'react'

import EmptyState from '../../../components/layout/EmptyState'
import Skeleton from '../../../components/layout/Skeleton'

/** Rows that stand in for the plants while a board first loads, under its real headings and as tall
 *  as a plant's row. `labels` names every column after Plant, as the plant rows do. */
export function LoadingRows({ labels }) {
    return Array.from({ length: 8 }, (_, row) => (
        <tr key={row} className="border-b border-border-light last:border-b-0">
            <td className="h-11 py-1 pl-4 pr-3">
                {row === 0 && (
                    <span role="status" className="sr-only">
                        Loading…
                    </span>
                )}
                <Skeleton className="h-4 w-24 max-w-full" />
            </td>
            {labels.map((label) => (
                <td key={label} data-label={label} className="h-11 px-3 py-1">
                    <Skeleton className="h-4 w-20 max-w-full" />
                </td>
            ))}
        </tr>
    ))
}

export function NoPlants() {
    return <EmptyState icon="fa-industry" title="No plants in this region." />
}
