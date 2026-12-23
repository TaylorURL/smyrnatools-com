/* eslint-disable react/forbid-dom-props */
import React, { memo } from 'react'

import { getStatusColor } from '../../constants/statuses/StatusPaletteConstants'
import { SHOP_DAYS_SHOWN_FROM, YARD_MARKS } from '../../constants/yards/YardBoardConstants'

const FOCUS =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1 focus-visible:ring-offset-bg-primary'

const statusColorOf = (tag) => getStatusColor(tag.status === 'In Shop' ? tag.statusLabel : tag.status)

const shopDays = (tag) => (tag.status === 'In Shop' && tag.days >= SHOP_DAYS_SHOWN_FROM ? ` ${tag.days}d` : '')

/** Everything a tag says, as one line, for its accessible name. */
export const describeTag = (tag) =>
    [
        `${tag.number} ${tag.statusLabel}${shopDays(tag)}`,
        tag.driver || (tag.driverMissing ? 'No Driver' : ''),
        tag.unverified && 'Not Verified',
        tag.serviceOverdue && 'Service Overdue',
        tag.issues > 0 && `${tag.issues} Open Issue${tag.issues === 1 ? '' : 's'}`
    ]
        .filter(Boolean)
        .join(', ')

/** The small icons for what is wrong with a truck, drawn as the switches draw them. */
export function YardMarks({ muted, tag }) {
    return YARD_MARKS.filter((mark) => mark.icon && mark.test(tag)).map((mark) => (
        <i
            key={mark.id}
            className={`fas ${mark.icon} shrink-0 text-[10px] ${muted ? 'text-text-tertiary' : mark.tone}`}
            aria-hidden="true"
        />
    ))
}

/** Most trucks wait for verification early in the week, so it is a line under the number and not one
 *  more icon on every tag. */
export const UNVERIFIED_LINE =
    'underline decoration-dotted decoration-2 underline-offset-[3px] decoration-text-tertiary'

/** One truck on the board, carrying its number. A truck in the shop takes a whole line, with its
 *  stage and days. `large` is the card used when the board holds one plant. `lit` is true or false
 *  while a switch is on, and null while none is. */
function YardTag({ large, lit, onSelect, selected, tag }) {
    const inShop = tag.status === 'In Shop'
    const muted = lit === false
    const shape = large
        ? 'min-h-16 flex-col items-stretch justify-center gap-1 px-3 py-2'
        : `h-6 items-center gap-1 px-1 max-lg:h-9 max-lg:px-2 ${inShop ? 'w-full' : ''}`
    const surface = selected
        ? 'border-accent bg-bg-tertiary'
        : lit
          ? 'border-text-secondary bg-bg-tertiary'
          : muted
            ? 'border-border-light bg-bg-primary'
            : 'border-border-medium bg-bg-primary hover:bg-bg-hover'
    const days = shopDays(tag)
    const number = (
        <span
            className={`min-w-0 truncate tabular-nums ${/\d/.test(tag.number) ? 'font-mono' : ''} ${
                large ? 'text-[15px] font-semibold' : 'text-xs font-medium'
            } ${muted ? 'text-text-tertiary' : 'text-text-primary'} ${tag.unverified ? UNVERIFIED_LINE : ''}`}
        >
            {tag.number}
        </span>
    )
    return (
        <button
            type="button"
            data-tag={tag.id}
            aria-label={describeTag(tag)}
            aria-pressed={selected}
            onClick={() => onSelect(tag.id)}
            style={{ borderLeftColor: muted ? undefined : statusColorOf(tag) }}
            className={`flex max-w-full cursor-pointer rounded-[3px] border border-l-[3px] border-solid text-left transition-colors duration-150 motion-reduce:transition-none ${shape} ${surface} ${FOCUS}`}
        >
            {large ? (
                <>
                    <span className="flex items-center gap-2">
                        {number}
                        <span className="ml-auto flex items-center gap-2">
                            <YardMarks muted={muted} tag={tag} />
                        </span>
                    </span>
                    <span
                        className={`flex items-baseline gap-2 text-[13px] ${muted ? 'text-text-tertiary' : 'text-text-secondary'}`}
                    >
                        <span className="min-w-0 flex-1 truncate">
                            {inShop
                                ? tag.statusLabel
                                : tag.driver || (tag.driverMissing ? 'No Driver' : tag.statusLabel)}
                        </span>
                        {tag.days && <span className="shrink-0 text-xs tabular-nums">{tag.days}d</span>}
                    </span>
                </>
            ) : (
                <>
                    {number}{' '}
                    {inShop && (
                        <span
                            className={`min-w-0 flex-1 truncate text-xs ${muted ? 'text-text-tertiary' : 'text-text-secondary'}`}
                        >
                            {tag.statusLabel}
                        </span>
                    )}
                    <YardMarks muted={muted} tag={tag} />{' '}
                    {days && (
                        <span
                            className={`shrink-0 text-xs font-medium tabular-nums ${muted ? 'text-text-tertiary' : 'text-text-primary'}`}
                        >
                            {days}
                        </span>
                    )}
                </>
            )}
        </button>
    )
}

export default memo(YardTag)
