import React from 'react'

/** List / cards switch: two square buttons sharing one outline, the current
 *  one filled with the surface colour and drawn in full-strength ink. */
export const ViewToggle = ({ viewMode, onChange }) => (
    <div
        className="inline-flex h-9 items-center rounded-[4px] border border-border-medium bg-bg-tertiary p-0.5"
        role="group"
        aria-label="View mode"
    >
        {['list', 'grid'].map((mode) => {
            const isActive = viewMode === mode
            return (
                <button
                    type="button"
                    key={mode}
                    className={`flex h-full w-8 items-center justify-center rounded-[3px] border-none text-[12px] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                        isActive
                            ? 'bg-bg-primary text-text-primary shadow-card'
                            : 'bg-transparent text-text-tertiary hover:text-text-primary'
                    }`}
                    onClick={() => onChange?.(mode)}
                    aria-pressed={isActive}
                    aria-label={`${mode} view`}
                >
                    <i className={`fas ${mode === 'list' ? 'fa-list' : 'fa-grip'}`} />
                </button>
            )
        })}
    </div>
)
