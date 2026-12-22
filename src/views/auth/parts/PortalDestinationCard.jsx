import React, { memo } from 'react'

import { MEDIA_FOCUS_CLS } from './LoginPanel'

/** Icon colours for each tone, brightened to read against the dark video. */
const TONE_STYLES = {
    accent: 'text-sky-300',
    info: 'text-blue-300',
    neutral: 'text-white/70',
    success: 'text-emerald-300'
}

/** A destination row: icon, title, note and arrow. With `href` it is a link that opens a new tab;
 *  with `onClick` it is a button. */
const PortalDestinationCard = memo(function PortalDestinationCard({
    title,
    description,
    icon,
    href,
    onClick,
    meta,
    tone = 'neutral'
}) {
    const isExternal = Boolean(href)
    const toneCls = TONE_STYLES[tone] || TONE_STYLES.neutral
    const baseClasses = [
        'group block w-full rounded-card border border-white/10 bg-slate-950/60 p-4 text-left no-underline backdrop-blur-xl',
        'transition-colors duration-150 ease-out motion-reduce:transition-none',
        'hover:border-white/20 hover:bg-slate-950/50 active:bg-slate-950/70',
        MEDIA_FOCUS_CLS
    ].join(' ')

    const content = (
        <div className="flex items-center gap-4">
            <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[4px] border border-white/10 bg-white/[0.06] ${toneCls}`}
                aria-hidden="true"
            >
                <i className={`fas fa-${icon} text-base`} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <span className="truncate font-heading text-[15px] font-bold tracking-tight text-white">
                        {title}
                    </span>
                    {meta && <span className="text-[12px] text-white/70">{meta}</span>}
                </div>
                <span className="text-[13px] leading-snug text-white/70">{description}</span>
            </div>
            <span
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center text-white/60 transition-colors duration-150 ease-out group-hover:text-white motion-reduce:transition-none"
                aria-hidden="true"
            >
                <i className={`fas ${isExternal ? 'fa-arrow-up-right-from-square' : 'fa-arrow-right'} text-xs`} />
            </span>
        </div>
    )

    if (isExternal) {
        return (
            <a href={href} target="_blank" rel="noopener noreferrer" className={baseClasses}>
                {content}
            </a>
        )
    }
    return (
        <button type="button" onClick={onClick} className={baseClasses}>
            {content}
        </button>
    )
})

export default PortalDestinationCard
