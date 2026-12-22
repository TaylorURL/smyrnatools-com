import React from 'react'

const TONES = {
    info: 'border-[color:var(--notice-info-border)] bg-[color:var(--notice-info-bg)] text-[color:var(--notice-info)]',
    warning:
        'border-[color:var(--notice-warning-border)] bg-[color:var(--notice-warning-bg)] text-[color:var(--notice-warning-strong)]'
}

/** A tinted note under a field or across a record card. Warnings carry an icon. */
export default function AssetNotice({ children, className = '', tone = 'warning' }) {
    return (
        <div
            className={`flex items-start gap-2 rounded-[4px] border px-3 py-2 text-[13px] leading-snug ${TONES[tone]} ${className}`}
        >
            {tone === 'warning' && (
                <i
                    className="fas fa-exclamation-triangle leading-snug text-[color:var(--notice-warning-icon)]"
                    aria-hidden="true"
                />
            )}
            <span className="min-w-0">{children}</span>
        </div>
    )
}
