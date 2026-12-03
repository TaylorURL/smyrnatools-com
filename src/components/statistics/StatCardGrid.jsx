import React from 'react'

/** One border around a row of `StatCard`s, like `StatGroup`. `columns={2}` fixes two columns, and
 *  then an odd last cell fills its whole row. */
export default function StatCardGrid({ children, className = '', columns }) {
    const colClass =
        columns === 2
            ? 'grid-cols-2 [&>*:last-child:nth-child(odd)]:col-span-2'
            : 'grid-cols-[repeat(auto-fit,minmax(120px,1fr))]'
    return (
        <div className={`overflow-hidden rounded-card border border-border-light bg-bg-primary ${className}`}>
            <div className={`-mb-px -mr-px grid ${colClass}`}>{children}</div>
        </div>
    )
}
