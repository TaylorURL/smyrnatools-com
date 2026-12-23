import React from 'react'

import { useDropdown } from '../../hooks/navigation/useDropdown'

/** Focus ring on the navy bar. It is white, since an accent ring would not show there. */
export const BAR_FOCUS =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80'

/** The panel under a button of the bar, and a row in it. */
export const MENU_PANEL =
    'absolute top-full z-panel mt-1 rounded-card border border-border-light bg-bg-primary p-1 text-text-primary shadow-modal animate-fade-in-fast motion-reduce:animate-none'
export const MENU_ITEM =
    'flex w-full items-center gap-3 rounded-[4px] border-none bg-transparent px-3 text-left text-[13px] text-text-primary transition-colors duration-150 hover:bg-bg-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'

/** A word on the bar, as tall as the bar. The page that is open has a white line under it. */
export const barItemClass = (isActive, compact) =>
    `relative flex h-14 shrink-0 items-center justify-center gap-2 border-none bg-transparent text-[14px] transition-colors duration-150 after:absolute after:bottom-0 after:h-[3px] ${BAR_FOCUS} ${
        compact ? 'w-11 after:inset-x-1' : 'px-2 after:inset-x-2 lg:px-3 lg:after:inset-x-3'
    } ${isActive ? 'font-medium text-white after:bg-white' : 'text-white/80 hover:bg-white/[0.08] hover:text-white'}`

/** A menu of the bar with its pages. In `compact` it shows its icon instead of its word. */
export default function NavigationMenu({ compact, icon, label, onSelect, pages, selectedView }) {
    const { close, containerRef, open, triggerProps } = useDropdown('menu')
    const holdsActive = pages.some((page) => page.id === selectedView)
    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                aria-label={compact ? label : undefined}
                title={compact ? label : undefined}
                {...triggerProps}
                className={`${barItemClass(holdsActive, compact)} ${open ? 'bg-white/[0.12] text-white' : ''}`}
            >
                {compact ? <i className={`fas ${icon}`} aria-hidden="true" /> : <span>{label}</span>}
                {!compact && <i className="fas fa-chevron-down text-[10px] text-white/70" aria-hidden="true" />}
            </button>
            {open && (
                <div role="menu" aria-label={label} className={`${MENU_PANEL} left-0 w-56`}>
                    {pages.map((page) => {
                        const isActive = page.id === selectedView
                        return (
                            <button
                                key={page.id}
                                type="button"
                                role="menuitem"
                                aria-current={isActive ? 'page' : undefined}
                                onClick={() => {
                                    close()
                                    onSelect(page.id)
                                }}
                                className={`${MENU_ITEM} h-9 ${isActive ? 'bg-bg-tertiary font-medium' : ''}`}
                            >
                                <i
                                    className={`fas ${page.icon} w-4 text-center text-text-secondary`}
                                    aria-hidden="true"
                                />
                                {page.label}
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
