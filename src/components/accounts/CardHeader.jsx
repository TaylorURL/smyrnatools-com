import React from 'react'

/** Header row used at the top of most account cards — title and an optional
 *  description, ruled off from the card body. */
export function CardHeader({ accentColor: _accentColor, description, icon: _icon, title }) {
    return (
        <div className="flex items-center gap-3 border-b border-border-light px-5 py-4">
            <div className="flex min-w-0 flex-col gap-0.5">
                <div className="font-heading text-[16px] font-semibold tracking-tight text-text-primary">{title}</div>
                {description && <div className="text-[12px] text-text-tertiary">{description}</div>}
            </div>
        </div>
    )
}
