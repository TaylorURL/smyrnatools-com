import React from 'react'

import CountBubble from '../../../components/badges/CountBubble'

/** Search hits that fall outside the filters, under a heading that depends on whether there are
 *  filtered results above. */
export default function AssetPotentialMatches({ children, count, hasFiltered }) {
    return (
        <>
            <div className="mx-4 mb-4 flex animate-fade-in-fast items-center gap-3 rounded-card border border-border-light bg-bg-tertiary px-3 py-2 motion-reduce:animate-none md:mx-6">
                <i className="fas fa-filter text-[12px] text-text-secondary" aria-hidden="true" />
                <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-semibold text-text-primary">
                        {hasFiltered ? 'Potential Matches' : 'Results Outside Current Filters'}
                    </span>
                    <span className="text-xs text-text-secondary">
                        {hasFiltered
                            ? '(hidden by active filters)'
                            : 'No exact filter matches — showing results that match your search'}
                    </span>
                </div>
                <CountBubble count={count} tone="neutral" ring="ring-bg-tertiary" title={String(count)} />
            </div>
            {children}
        </>
    )
}
