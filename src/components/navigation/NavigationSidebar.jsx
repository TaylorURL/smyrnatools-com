/* eslint-disable react/forbid-dom-props */
import React, { useEffect, useRef, useState } from 'react'

import NavigationPages from './NavigationPages'
import NavigationTopBar from './NavigationTopBar'

/** How long the pointer rests on the icon strip before it opens, so passing over it does nothing. */
const HOVER_OPEN_MS = 160

/** Desktop and tablet shell: the navy bar on top, and a strip of page icons on the left that opens
 *  over the page to show names. `openOnHover` also opens it under a resting mouse pointer. */
export default function NavigationSidebar({
    children,
    footer,
    groupFlags,
    onMenuClick,
    openOnHover,
    standaloneItems,
    visibleMenuItems,
    ...barProps
}) {
    const [open, setOpen] = useState(false)
    const hoverTimerRef = useRef(null)
    const stopHoverTimer = () => clearTimeout(hoverTimerRef.current)

    useEffect(() => stopHoverTimer, [])
    useEffect(() => {
        if (!open) return undefined
        const handleKey = (e) => {
            if (e.key === 'Escape') setOpen(false)
        }
        const handlePointer = (e) => {
            const inside = e.target.closest?.('#navigation-pages, [aria-controls="navigation-pages"]')
            if (!inside) setOpen(false)
        }
        document.addEventListener('keydown', handleKey)
        document.addEventListener('mousedown', handlePointer)
        return () => {
            document.removeEventListener('keydown', handleKey)
            document.removeEventListener('mousedown', handlePointer)
        }
    }, [open])

    const handleMenuClick = (id) => {
        stopHoverTimer()
        setOpen(false)
        onMenuClick(id)
    }

    return (
        // Both sizes are published as custom properties, so screens that fix themselves to the
        // viewport (the record pages) start beside the strip and under the bar.
        <div
            className="flex min-h-0 w-full flex-1 flex-col overflow-hidden"
            style={{ '--rail-width': '56px', '--topbar-height': '48px' }}
        >
            <NavigationTopBar
                {...barProps}
                menuOpen={open}
                onMenuClick={handleMenuClick}
                onToggleMenu={() => setOpen((value) => !value)}
            />
            <div className="flex min-h-0 flex-1">
                <div className="relative z-nav w-14 shrink-0">
                    <nav
                        id="navigation-pages"
                        aria-label="Primary"
                        onPointerEnter={(e) => {
                            if (!openOnHover || e.pointerType !== 'mouse') return
                            stopHoverTimer()
                            hoverTimerRef.current = setTimeout(() => setOpen(true), HOVER_OPEN_MS)
                        }}
                        onPointerLeave={(e) => {
                            stopHoverTimer()
                            if (openOnHover && e.pointerType === 'mouse') setOpen(false)
                        }}
                        className={`absolute inset-y-0 left-0 flex flex-col gap-px overflow-y-auto overflow-x-hidden border-r border-border-light bg-bg-primary p-2 transition-[width] duration-150 ease-out motion-reduce:transition-none ${
                            open ? 'w-60 shadow-modal [scrollbar-width:thin]' : 'w-14 [scrollbar-width:none]'
                        }`}
                    >
                        <NavigationPages
                            groupFlags={groupFlags}
                            onMenuClick={handleMenuClick}
                            selectedView={barProps.selectedView}
                            showLabels={open}
                            standaloneItems={standaloneItems}
                            visibleMenuItems={visibleMenuItems}
                        />
                    </nav>
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                    <main
                        className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-bg-secondary lg:pr-[var(--truck-panel-width,0px)]"
                        data-content-scroll
                    >
                        {children}
                    </main>
                    {footer}
                </div>
            </div>
        </div>
    )
}
