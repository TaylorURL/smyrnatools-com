/* eslint-disable react/forbid-dom-props */
import React, { useCallback, useEffect, useRef, useState } from 'react'

import { SRM_LOGO_URL } from '../../constants/media/MediaURLConstants'
import { ICONS, MATERIAL_LOGISTICS_ITEMS, NAVIGATION_GROUPS } from '../../constants/navigation/NavigationConstants'
import { useMenuKeyboard } from '../../hooks/navigation/useMenuKeyboard'
import { NavigationTopBar } from './NavigationTopBar'

/** White, since the accent is not made to show on the navy. */
const RAIL_FOCUS =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/[0.8]'

/** Names too long for one line under an icon. */
const SHORT_LABELS = { 'Heavy Equipment': 'Equipment' }

const railItemClass = (isActive, compact) =>
    `relative flex w-full shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-[4px] border-none px-0 text-center text-[12px] leading-none transition-colors duration-150 motion-reduce:transition-none ${RAIL_FOCUS} ${
        compact ? 'h-11' : 'h-[50px]'
    } ${isActive ? 'bg-[color:var(--srm-navy-tab)] font-medium text-[color:var(--srm-navy-ink)]' : 'bg-transparent text-white/[0.82] hover:bg-white/[0.12] hover:text-white active:bg-white/[0.2]'}`

/** One page: an icon over its name, or the icon alone in the compact rail. */
function RailItem({ compact, icon, isActive, label, onClick, ...menuProps }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={railItemClass(isActive, compact)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={label}
            title={label}
            {...menuProps}
        >
            <i className={`fas ${icon} text-[15px]`} aria-hidden="true" />
            {!compact && <span className="whitespace-nowrap">{SHORT_LABELS[label] || label}</span>}
        </button>
    )
}

/** The Material Logistics pages, in a menu that opens beside the rail. It is placed against the
 *  window, since the rail scrolls and would cut it off. */
function MaterialsMenu({ compact, items, onMenuClick, selectedView }) {
    const [top, setTop] = useState(null)
    const containerRef = useRef(null)
    const open = top !== null
    const close = useCallback(() => setTop(null), [])
    const focusFirst = useMenuKeyboard(containerRef, open, close)

    useEffect(() => {
        if (!open) return undefined
        const handlePointer = (e) => {
            if (!containerRef.current?.contains(e.target)) close()
        }
        document.addEventListener('mousedown', handlePointer)
        return () => document.removeEventListener('mousedown', handlePointer)
    }, [open, close])

    return (
        <div ref={containerRef}>
            <RailItem
                compact={compact}
                icon={ICONS['Material Logistics']}
                label="Materials"
                isActive={items.some((item) => item.id === selectedView)}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={(e) => {
                    setTop(open ? null : e.currentTarget.getBoundingClientRect().top)
                    if (!open && e.detail === 0) focusFirst()
                }}
            />
            {open && (
                <div
                    role="menu"
                    aria-label="Materials"
                    style={{ top }}
                    className="fixed left-[calc(var(--rail-width)+4px)] z-panel w-52 animate-fade-in-fast rounded-card border border-border-light bg-bg-primary p-1 shadow-modal motion-reduce:animate-none"
                >
                    {items.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            role="menuitem"
                            aria-current={item.id === selectedView ? 'page' : undefined}
                            onClick={() => {
                                close()
                                onMenuClick(item.id)
                            }}
                            className={`flex h-9 w-full cursor-pointer items-center gap-3 rounded-[4px] border-none px-3 text-left text-[13px] text-text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${item.id === selectedView ? 'bg-bg-tertiary font-medium' : 'bg-transparent hover:bg-bg-hover'}`}
                        >
                            <i
                                className={`fas ${ICONS[item.id]} w-4 text-center text-text-secondary`}
                                aria-hidden="true"
                            />
                            {item.text}
                        </button>
                    ))}
                </div>
            )}
        </div>
    )
}

/** Desktop and tablet shell: a navy rail of pages, then the top bar, the page and the footer beside
 *  it. `compact` drops the names; `onToggleCompact` adds the button that switches it. */
export default function NavigationSidebar({
    children,
    compact,
    footer,
    onMenuClick,
    onToggleCompact,
    selectedView,
    visibleMenuItems,
    ...barProps
}) {
    const groups = NAVIGATION_GROUPS.map((ids) =>
        ids.map((id) => visibleMenuItems.find((item) => item.id === id)).filter(Boolean)
    ).filter((items) => items.length > 0)

    return (
        // The rail's width and the bar's height are published as custom properties so screens that
        // fix themselves to the window (the records) start beside and under them.
        <div
            className="flex min-h-0 w-full flex-1 overflow-hidden"
            style={{ '--rail-width': compact ? '64px' : '88px', '--topbar-height': '52px' }}
        >
            <aside
                className="z-nav flex h-full w-[var(--rail-width)] shrink-0 flex-col bg-srm-navy"
                aria-label="Navigation"
            >
                <div className="flex h-[52px] shrink-0 items-center justify-center">
                    <img
                        src={SRM_LOGO_URL}
                        alt="Smyrna Ready Mix"
                        width={223}
                        height={85}
                        className={`h-auto ${compact ? 'w-12' : 'w-[68px]'}`}
                        draggable={false}
                    />
                </div>
                <nav
                    aria-label="Primary"
                    className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overflow-x-hidden px-1 py-1 [scrollbar-width:none]"
                >
                    {groups.map((items) => (
                        <div
                            key={items[0].id}
                            className="flex flex-col gap-0.5 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-white/[0.16] [&:not(:first-child)]:pt-2"
                        >
                            {MATERIAL_LOGISTICS_ITEMS.includes(items[0].id) ? (
                                <MaterialsMenu
                                    compact={compact}
                                    items={items}
                                    onMenuClick={onMenuClick}
                                    selectedView={selectedView}
                                />
                            ) : (
                                items.map((item) => (
                                    <RailItem
                                        key={item.id}
                                        compact={compact}
                                        icon={ICONS[item.id]}
                                        label={item.text}
                                        isActive={selectedView === item.id}
                                        onClick={() => onMenuClick(item.id)}
                                    />
                                ))
                            )}
                        </div>
                    ))}
                </nav>
                {onToggleCompact && (
                    <div className="shrink-0 p-1">
                        <button
                            type="button"
                            onClick={onToggleCompact}
                            aria-label={compact ? 'Expand Sidebar' : 'Collapse Sidebar'}
                            title={compact ? 'Expand Sidebar' : 'Collapse Sidebar'}
                            className={`flex h-9 w-full cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-white/[0.82] transition-colors duration-150 hover:bg-white/[0.12] hover:text-white ${RAIL_FOCUS}`}
                        >
                            <i
                                className={`fas ${compact ? 'fa-angles-right' : 'fa-angles-left'} text-[12px]`}
                                aria-hidden="true"
                            />
                        </button>
                    </div>
                )}
            </aside>
            <div className="flex min-w-0 flex-1 flex-col">
                <NavigationTopBar onMenuClick={onMenuClick} selectedView={selectedView} {...barProps} />
                <main
                    className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-bg-secondary"
                    data-content-scroll
                >
                    {children}
                </main>
                {footer}
            </div>
        </div>
    )
}
