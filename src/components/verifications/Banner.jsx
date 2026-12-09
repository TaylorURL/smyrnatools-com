/* eslint-disable react/forbid-dom-props */
import React from 'react'

export function Banner({ children, icon, tone = 'warn' }) {
    const palette =
        tone === 'danger'
            ? { accent: 'var(--status-danger)', bg: 'var(--notice-danger-surface)', fg: 'var(--notice-danger-soft)' }
            : tone === 'info'
              ? { accent: 'var(--text-tertiary)', bg: 'var(--bg-secondary)', fg: 'var(--text-secondary)' }
              : {
                    accent: 'var(--notice-warning-icon)',
                    bg: 'var(--notice-warning-bg)',
                    fg: 'var(--notice-warning-strong)'
                }
    return (
        <div
            className="mb-2.5 flex items-start gap-2 rounded-[4px] border px-3 py-2 text-[13px] leading-snug"
            style={{
                background: palette.bg,
                borderColor: `color-mix(in srgb, ${palette.accent} 35%, transparent)`,
                color: palette.fg
            }}
        >
            {icon && <i className={`fas ${icon} text-[11px] shrink-0 leading-[1.4]`} />}
            <span>{children}</span>
        </div>
    )
}
