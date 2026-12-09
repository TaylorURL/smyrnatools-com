import React from 'react'

import { SECTION_SUBTITLE_CLASS, SECTION_TITLE_CLASS } from '../../constants/verifications/VerificationModalConstants'

export function Section({ children, expanded, onToggle, status, subtitle, title }) {
    return (
        <div className="rounded-md overflow-hidden bg-bg-primary border border-border-light">
            <button
                type="button"
                onClick={onToggle}
                className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left cursor-pointer border-none transition-[colors,transform] duration-150 ease-out motion-reduce:transition-none hover:bg-bg-tertiary bg-transparent"
                aria-expanded={expanded}
            >
                <span className="shrink-0">{status}</span>
                <span className="flex-1 min-w-0">
                    <span className={SECTION_TITLE_CLASS}>{title}</span>
                    {subtitle && <span className={`${SECTION_SUBTITLE_CLASS} block truncate`}>{subtitle}</span>}
                </span>
                <i
                    className={`fas fa-chevron-down text-[10px] text-text-tertiary transition-transform ${
                        expanded ? 'rotate-180' : ''
                    }`}
                />
            </button>
            {expanded && <div className="px-3.5 py-3 bg-bg-primary border-t border-border-light">{children}</div>}
        </div>
    )
}
