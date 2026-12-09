/* eslint-disable react/forbid-dom-props */
import React from 'react'

export const MobileViewToggle = ({ viewMode, onChange, accentColor }) => (
    <div className="flex gap-2">
        {[
            { icon: 'fa-list', label: 'List', mode: 'list' },
            { icon: 'fa-th-large', label: 'Grid', mode: 'grid' }
        ].map(({ mode, icon, label }) => {
            const isActive = viewMode === mode
            return (
                <button
                    type="button"
                    key={mode}
                    className="flex items-center justify-center gap-1.5 flex-1 rounded text-[12px] font-semibold py-2 cursor-pointer"
                    style={{
                        background: isActive ? `${accentColor}14` : 'var(--bg-secondary)',
                        border: `1px solid ${isActive ? accentColor : 'var(--border-light)'}`,
                        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)'
                    }}
                    onClick={() => onChange?.(mode)}
                    aria-label={`${label} view`}
                >
                    <i className={`fas ${icon}`} />
                    <span>{label}</span>
                </button>
            )
        })}
    </div>
)
