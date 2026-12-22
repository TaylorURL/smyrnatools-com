import React from 'react'

/** One border around a row of `StatCard`s, like `StatGroup`: two across on a phone, where an odd
 *  last cell fills its row, and one row above that. `columns={2}` keeps two across everywhere. */
export default function StatCardGrid({ children, columns }) {
    const wideClass =
        columns === 2
            ? ''
            : 'md:grid-cols-[repeat(auto-fit,minmax(120px,1fr))] md:[&>*:last-child:nth-child(odd)]:col-span-1'
    return (
        <div className="overflow-hidden rounded-card border border-border-light bg-bg-primary">
            <div className={`-mb-px -mr-px grid grid-cols-2 [&>*:last-child:nth-child(odd)]:col-span-2 ${wideClass}`}>
                {children}
            </div>
        </div>
    )
}
