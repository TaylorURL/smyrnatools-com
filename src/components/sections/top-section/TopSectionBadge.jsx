import React, { useMemo } from 'react'

import { BADGE_PILL_TINTS } from '../../../constants/sections/TopSectionConstants'

const SEGMENT =
    'group inline-flex items-baseline gap-2 rounded-[3px] border-none bg-transparent px-2 py-1 text-[13px] text-text-secondary cursor-pointer transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary'

/** Splits "5 Active · 2 Shop" into clickable counts that filter the list; anything else is plain
 *  text. Colours go in `style` because Tailwind can't see runtime values. */
const TopSectionBadge = ({ children, onPillClick }) => {
    const text = typeof children === 'string' ? children : ''
    // Keyed on the string itself, so a pill click re-renders without re-running
    // the split and the per-segment regex over a summary that has not moved.
    const parsed = useMemo(
        () =>
            text
                .split('·')
                .map((segment) => {
                    const match = segment.trim().match(/^(\d+)\s+(.+)$/)
                    return match ? { count: match[1], label: match[2] } : null
                })
                .filter(Boolean),
        [text]
    )

    if (parsed.length < 2) return <span className="text-[13px] text-text-secondary">{children}</span>

    return (
        <div className="-ml-2 flex flex-wrap items-baseline gap-1">
            {parsed.map(({ count, label }) => {
                const tint = BADGE_PILL_TINTS[label]
                if (!tint) return null
                const isZeroVariant = label === 'Drivers Without a Truck' && Number(count) === 0
                return (
                    <button type="button" key={label} onClick={() => onPillClick?.(label)} className={SEGMENT}>
                        <span
                            className="relative -top-px inline-block h-2 w-2 shrink-0 self-center rounded-full"
                            style={{ background: isZeroVariant ? 'var(--status-spare)' : tint }}
                            aria-hidden="true"
                        />
                        <span className="font-heading text-[20px] font-semibold leading-none tabular-nums text-text-primary">
                            {count}
                        </span>
                        <span>{label}</span>
                    </button>
                )
            })}
        </div>
    )
}

export default TopSectionBadge
