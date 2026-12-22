import React from 'react'

const OPTIONS = [
    { icon: 'fa-list', label: 'List', mode: 'list' },
    { icon: 'fa-grip', label: 'Grid', mode: 'grid' }
]

/** List or cards. Icons only in the desktop toolbar, icon and word in the phone's filter panel. */
export const ViewToggle = ({ viewMode, onChange, iconOnly = false }) => (
    <div
        className="flex h-9 rounded-[4px] border border-border-medium bg-bg-primary"
        role="group"
        aria-label="View mode"
    >
        {OPTIONS.map(({ mode, icon, label }) => (
            <button
                type="button"
                key={mode}
                className={`flex min-w-9 flex-1 cursor-pointer items-center justify-center gap-2 border-0 border-border-medium text-[13px] transition-colors duration-150 first:rounded-l-[3px] last:rounded-r-[3px] last:border-l focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                    viewMode === mode
                        ? 'bg-bg-tertiary font-medium text-text-primary'
                        : 'bg-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                }`}
                onClick={() => onChange?.(mode)}
                aria-pressed={viewMode === mode}
                aria-label={`${label} view`}
            >
                <i className={`fas ${icon} text-[12px]`} aria-hidden="true" />
                {!iconOnly && <span>{label}</span>}
            </button>
        ))}
    </div>
)
