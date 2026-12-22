/* eslint-disable react/forbid-dom-props */
import React from 'react'

import Badge from '../badges/Badge'

/** A titled list of `TimelineItem`s. */
export function Timeline({ children, title }) {
    return (
        <section>
            {title && <TimelineSectionTitle title={title} />}
            <ul className="m-0 list-none p-0">{children}</ul>
        </section>
    )
}

/** One history entry, laid out the same on every tab: its date, what happened, then a duration or
 *  buttons in `end`. On a phone the date and `end` share the line above the entry. The date column
 *  holds a range of two dates; `narrowDate` sizes it for one. */
export default function TimelineItem({ badge, children, date, dotColor, end, isCurrent, label, narrowDate = false }) {
    return (
        <li
            className={`grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 border-b border-border-light py-3 last:border-b-0 ${narrowDate ? 'md:grid-cols-[152px_minmax(0,1fr)_auto]' : 'md:grid-cols-[264px_minmax(0,1fr)_auto]'}`}
        >
            <div className="text-[12px] tabular-nums text-text-secondary">{date}</div>
            <div className="col-span-2 row-start-2 min-w-0 md:col-span-1 md:row-start-auto">
                <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-text-primary">
                    {dotColor && (
                        <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ background: dotColor }}
                            aria-hidden="true"
                        />
                    )}
                    {label}
                    {isCurrent && <Badge tone="success">Current</Badge>}
                    {badge}
                </div>
                {children}
            </div>
            {end && (
                <div className="col-start-2 row-start-1 text-right text-[12px] font-medium tabular-nums text-text-primary md:col-start-3 md:row-start-auto">
                    {end}
                </div>
            )}
        </li>
    )
}

export function TimelineSectionTitle({ title }) {
    return <h3 className="m-0 font-heading text-[15px] font-semibold text-text-primary">{title}</h3>
}

/** An old value, struck through, and the value that replaced it. */
export function ValueChange({ from, to }) {
    return (
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-[13px]">
            <span className="text-text-secondary line-through">{from}</span>
            <i className="fas fa-arrow-right text-[12px] text-text-tertiary" aria-hidden="true" />
            <span className="font-medium text-text-primary">{to}</span>
        </span>
    )
}
