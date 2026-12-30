/* eslint-disable react/forbid-dom-props */
import React from 'react'

/** The most characters a value keeps the big size with on a phone, so a plant's name isn't broken in two. */
const LONG_VALUE = 10

/** One number with its label and an optional hint. Put it inside a `StatGroup`, which draws the
 *  borders. */
export function Stat({ hint, label, value, valueColor }) {
    return (
        <div className="flex min-w-0 flex-col gap-1 border-b border-r border-border-light bg-bg-primary px-4 py-3">
            <span className="text-[12px] text-text-secondary">{label}</span>
            <span
                className={`break-words font-heading text-[28px] font-semibold leading-tight tabular-nums ${typeof value === 'string' && value.length > LONG_VALUE ? 'max-md:text-[20px]' : ''}`}
                style={{ color: valueColor || 'var(--text-primary)' }}
            >
                {value}
            </span>
            {hint && <span className="text-[12px] text-text-secondary">{hint}</span>}
        </div>
    )
}

const STAT_COLUMNS = {
    3: '[&>:last-child]:col-span-2 [@container(min-width:400px)]:grid-cols-3 [@container(min-width:400px)]:[&>:last-child]:col-span-1',
    4: '[@container(min-width:520px)]:grid-cols-4',
    5: '[&>:last-child]:col-span-2 [@container(min-width:720px)]:grid-cols-5 [@container(min-width:720px)]:[&>:last-child]:col-span-1',
    6: '[@container(min-width:480px)_and_(max-width:899.98px)]:grid-cols-3 [@container(min-width:900px)]:grid-cols-[repeat(6,auto)]',
    8: '[@container(min-width:520px)_and_(max-width:1039.98px)]:grid-cols-4 [@container(min-width:1040px)]:grid-cols-8'
}

/** Draws one border around a row of `Stat`s. The row follows the strip's own width, not the
 *  window's: all in one row when they fit, otherwise two across with an odd last one taking the
 *  whole line. Six in a row are as wide as their text, so a long value keeps to one line. The
 *  grid is shifted out by 1px so the outer edges of the cells sit under that border instead of
 *  doubling it. */
export function StatGroup({ children, className = '' }) {
    const count = React.Children.toArray(children).length
    return (
        <div
            className={`overflow-hidden rounded-card border border-border-light bg-bg-primary [container-type:inline-size] ${className}`}
        >
            <div className={`-mb-px -mr-px grid grid-cols-2 ${STAT_COLUMNS[count] || ''}`}>{children}</div>
        </div>
    )
}

/** A bordered card with a header row (title and an optional slot on the right) above the
 *  content. */
export function Panel({ children, id, right, title, className = '', innerClassName = 'p-4' }) {
    return (
        <section
            id={id}
            className={`scroll-mt-4 overflow-clip rounded-card border border-border-light bg-bg-primary ${className}`}
        >
            {(title || right) && (
                <header className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border-light px-4 py-2">
                    {title && (
                        <h2 className="m-0 min-w-0 truncate font-heading text-[15px] font-semibold text-text-primary">
                            {title}
                        </h2>
                    )}
                    <div className="flex-1" />
                    {right}
                </header>
            )}
            <div className={innerClassName}>{children}</div>
        </section>
    )
}
