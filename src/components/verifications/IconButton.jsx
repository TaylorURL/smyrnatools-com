import React from 'react'

const TONE_CLS = {
    danger: 'text-text-secondary hover:text-status-danger',
    success: 'text-status-active'
}

export function IconButton({ icon, onClick, title, tone }) {
    return (
        <button
            type="button"
            onClick={onClick}
            title={title}
            aria-label={title}
            className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent transition-colors duration-150 hover:bg-bg-hover active:bg-bg-tertiary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg-primary max-md:h-11 max-md:w-11 motion-reduce:transition-none ${TONE_CLS[tone]}`}
        >
            <i className={`fas ${icon} text-[14px]`} aria-hidden="true" />
        </button>
    )
}
