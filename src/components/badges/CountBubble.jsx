import React from 'react'

/** Fill and number colour per tone. Status fills are light in the dark theme, so their number takes
 *  the page surface: white in light, near black in dark. The accent is the user's own colour, the
 *  same in both themes, so it keeps the colour made for it. */
const TONE_CLS = {
    accent: 'bg-accent text-[color:var(--on-accent)]',
    danger: 'bg-status-danger text-bg-primary',
    info: 'bg-status-shop text-bg-primary',
    neutral: 'bg-status-spare text-bg-primary',
    success: 'bg-status-active text-bg-primary',
    warning: 'bg-status-warning text-bg-primary'
}

const SIZE_CLS = {
    md: 'h-5 min-w-5 px-1 text-[12px]',
    sm: 'h-4 min-w-4 px-1 text-[12px]'
}

/** Count label capped at "9+" (sm) or "99+" (md), so the bubble stays round
 *  for the single digits it shows nearly all the time. */
const formatCount = (count, size) => {
    const cap = size === 'sm' ? 9 : 99
    return count > cap ? `${cap}+` : String(count)
}

/** A count pinned to the corner of an icon or avatar; renders nothing for zero. `ring` is a ring
 *  colour class matching the surface beneath, and the caller positions it with `className`. */
export default function CountBubble({
    count,
    tone = 'danger',
    size = 'md',
    ring = 'ring-bg-primary',
    className = '',
    title
}) {
    if (!count || count <= 0) return null
    return (
        <span
            className={`pointer-events-none inline-flex items-center justify-center rounded-full font-bold leading-none tabular-nums ring-2 ${ring} ${TONE_CLS[tone] ?? TONE_CLS.danger} ${SIZE_CLS[size] ?? SIZE_CLS.md} ${className}`}
            title={title}
            aria-hidden={title ? undefined : 'true'}
        >
            {formatCount(count, size)}
        </span>
    )
}
