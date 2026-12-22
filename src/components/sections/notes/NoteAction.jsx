import React from 'react'

/** Colour per tone. Only Resolve is coloured at rest; Delete turns red on hover. */
const TONE_CLS = {
    danger: 'text-text-secondary hover:text-status-danger',
    neutral: 'text-text-secondary hover:text-text-primary',
    success: 'text-status-active'
}

/** A quiet text button on a comment or issue row. `label` is its spoken name. */
export default function NoteAction({ children, label, onClick, tone = 'neutral' }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={label}
            className={`inline-flex h-7 shrink-0 cursor-pointer items-center rounded-[4px] border-none bg-transparent px-2 text-[12px] font-medium transition-colors duration-150 hover:bg-bg-hover active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary motion-reduce:transition-none ${TONE_CLS[tone]}`}
        >
            {children}
        </button>
    )
}
