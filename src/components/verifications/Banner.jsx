import React from 'react'

const TONE_CLS = {
    danger: 'border-[color:var(--notice-danger-border)] bg-[color:var(--notice-danger-bg)] text-[color:var(--notice-danger-strong)]',
    warn: 'border-[color:var(--notice-warning-border)] bg-[color:var(--notice-warning-bg)] text-[color:var(--notice-warning-strong)]'
}

/** A flat notice. Pass `role="alert"` when it appears in answer to an action. */
export function Banner({ children, icon, role, tone = 'warn' }) {
    return (
        <div
            role={role}
            className={`flex w-full items-start gap-2 rounded-[4px] border px-3 py-2 text-[13px] leading-snug ${TONE_CLS[tone]}`}
        >
            <i className={`fas ${icon} mt-0.5 shrink-0 text-[12px]`} aria-hidden="true" />
            <span className="min-w-0 break-words">{children}</span>
        </div>
    )
}
