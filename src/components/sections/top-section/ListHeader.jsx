/* eslint-disable react/forbid-dom-props */
import React from 'react'

/** Column headings drawn as the top of the list's card, with the same border and padding so each
 *  heading lines up with its column. */
export const ListHeader = ({ labels, colWidths, sortKey, sortDirection, onHeaderClick }) => (
    <div className="flex items-center rounded-t-card border border-border-light bg-bg-tertiary">
        {labels.map((label, index) => {
            const colWidth = colWidths[index] || 'auto'
            const isFlex = colWidth === 'flex' || colWidth === 'auto'
            const isActive = sortKey === label
            return (
                <button
                    type="button"
                    key={label}
                    className="flex h-9 items-center justify-start gap-1.5 rounded border-none bg-transparent px-3 text-[12px] font-medium normal-case cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                    style={{
                        ...(isFlex ? { flex: 1, minWidth: 0 } : { flexShrink: 0, width: colWidth }),
                        color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                        textAlign: 'left'
                    }}
                    onClick={() => onHeaderClick?.(label)}
                >
                    <span className="truncate">{label}</span>
                    {isActive && (
                        <i
                            className={`fas fa-arrow-${sortDirection === 'asc' ? 'up' : 'down'} text-[9px]`}
                            style={{ color: 'var(--text-primary)' }}
                        />
                    )}
                </button>
            )
        })}
    </div>
)
