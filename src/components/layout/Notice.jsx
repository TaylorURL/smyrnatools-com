import React from 'react'

const TONES = {
    danger: {
        box: 'border-status-danger/30 bg-status-danger/10',
        icon: 'fa-exclamation-circle',
        ink: 'text-status-danger'
    },
    info: { box: 'border-status-shop/30 bg-status-shop/10', icon: 'fa-info-circle', ink: 'text-status-shop' },
    success: { box: 'border-status-active/30 bg-status-active/10', icon: 'fa-check-circle', ink: 'text-status-active' },
    warning: {
        box: 'border-status-warning/30 bg-status-warning/10',
        icon: 'fa-exclamation-triangle',
        ink: 'text-status-warning'
    }
}

/** A tinted note on a page, in a card or in a dialog. One that appears in answer to an action needs
 *  a `role`, which also fades it in. `action` is a button at the right end; `icon` replaces the tone's own. */
export default function Notice({ action, children, className = '', icon, role, tone = 'warning', ...rest }) {
    return (
        <div
            role={role}
            {...rest}
            className={`flex w-full items-start gap-2 rounded-card border px-4 py-3 text-[13px] leading-snug text-text-primary ${TONES[tone].box} ${role ? 'animate-fade-slide-in motion-reduce:animate-none' : ''} ${className}`}
        >
            <i className={`fas ${icon || TONES[tone].icon} ${TONES[tone].ink} mt-0.5 shrink-0`} aria-hidden="true" />
            <span className="min-w-0 flex-1 break-words">{children}</span>
            {action && <div className="-my-2 -mr-2 shrink-0">{action}</div>}
        </div>
    )
}
