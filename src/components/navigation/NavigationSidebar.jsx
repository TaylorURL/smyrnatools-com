/* eslint-disable react/forbid-dom-props */
import React, { useCallback, useEffect, useRef, useState } from 'react'

import { SRM_LOGO_URL } from '../../constants/media/MediaURLConstants'
import {
    ADMIN_ITEMS,
    ASSET_ITEMS,
    ICONS,
    MATERIAL_LOGISTICS_ITEMS,
    PEOPLE_ITEMS,
    TOOLS_ITEMS
} from '../../constants/navigation/NavigationConstants'
import { useMenuKeyboard } from '../../hooks/navigation/useMenuKeyboard'
import CountBubble from '../badges/CountBubble'

/** The rail colour: the user's accent mixed almost to black, so it shows without a bright strip
 *  down the left edge. */
export const sidebarBackground = (accentColor) => `color-mix(in srgb, ${accentColor} 20%, #0e0f11)`

const GROUPS = [
    {
        items: TOOLS_ITEMS,
        key: 'hasTools',
        label: 'Tools',
        submenu: {
            icon: ICONS['Material Logistics'],
            items: MATERIAL_LOGISTICS_ITEMS,
            key: 'hasLogistics',
            label: 'Materials'
        }
    },
    { items: ASSET_ITEMS, key: 'hasAssets', label: 'Fleet' },
    { items: PEOPLE_ITEMS, key: 'hasPeople', label: 'People' },
    { items: ADMIN_ITEMS, key: 'hasAdmin', label: 'Admin' }
]

const regionCodeOf = (r) => r.regionCode || r.region_code
const regionNameOf = (r) => r.regionName || r.region_name

/** Focus ring on the rail and the phone bar. It is white, since the rail is tinted with the accent
 *  and an accent ring would not show. */
export const RAIL_FOCUS =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/[0.8]'

/** A row of the rail. The side padding puts the icon at the same place in the open and the compact
 *  rail. `touch` is the phone drawer, where rows are tall enough for a thumb. */
const itemClass = (isActive, touch) =>
    `group relative flex w-full shrink-0 items-center gap-3 rounded-[4px] border-none px-3 text-left text-[13px] cursor-pointer transition-colors duration-150 ease-out motion-reduce:transition-none ${RAIL_FOCUS} ${
        touch ? 'h-11' : 'h-9'
    } ${isActive ? 'bg-white/[0.11] font-medium text-white' : 'bg-transparent text-white/[0.68] hover:bg-white/[0.06] hover:text-white active:bg-white/[0.14]'}`

const iconClass = (icon, isActive) =>
    `fas ${icon} w-4 shrink-0 text-center ${isActive ? 'text-white' : 'text-white/[0.6] group-hover:text-white/[0.8]'}`

/** One destination in the rail. In compact mode the label moves to a
 *  tooltip and the count to a dot on the icon. */
function SidebarItem({ icon, label, isActive, compact, touch, onClick, count = 0, countTone = 'danger' }) {
    const cap = compact ? 9 : 99
    return (
        <button
            type="button"
            onClick={onClick}
            className={itemClass(isActive, touch)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={count > 0 ? `${label}, ${count > cap ? `${cap}+` : count}` : compact ? label : undefined}
            title={label}
        >
            <i className={iconClass(icon, isActive)} aria-hidden="true" />
            {!compact && <span className="min-w-0 flex-1 truncate">{label}</span>}{' '}
            <CountBubble
                count={count}
                size={compact ? 'sm' : 'md'}
                tone={countTone}
                ring="ring-transparent"
                className={compact ? 'absolute right-0.5 top-0.5' : 'shrink-0'}
            />
        </button>
    )
}

/** A rail item that opens a list of pages under it. It starts closed; while closed, it is highlighted
 *  when one of its pages is open. In compact mode it opens its first page instead. */
function SidebarSubmenu({ icon, label, items, selectedView, compact, touch, onMenuClick }) {
    const [open, setOpen] = useState(false)
    const holdsActive = items.some((item) => item.id === selectedView)
    return (
        <>
            <button
                type="button"
                onClick={() => (compact ? onMenuClick(items[0].id) : setOpen((value) => !value))}
                className={itemClass(holdsActive && (compact || !open), touch)}
                aria-expanded={compact ? undefined : open}
                aria-label={compact ? label : undefined}
                title={label}
            >
                <i className={iconClass(icon, holdsActive)} aria-hidden="true" />
                {!compact && (
                    <span className={`min-w-0 flex-1 truncate ${holdsActive ? 'font-medium' : ''}`}>{label}</span>
                )}
                {!compact && (
                    <i
                        className={`fas fa-chevron-right w-4 text-center text-xs text-white/[0.6] transition-transform duration-200 ease-out motion-reduce:transition-none ${open ? 'rotate-90' : ''}`}
                        aria-hidden="true"
                    />
                )}
            </button>
            {!compact && open && (
                <div className="flex animate-fade-in-fast flex-col gap-px motion-reduce:animate-none">
                    {items.map((item) => {
                        const isActive = item.id === selectedView
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => onMenuClick(item.id)}
                                className={`${itemClass(isActive, touch)} pl-10`}
                                aria-current={isActive ? 'page' : undefined}
                                title={item.text}
                            >
                                <span className="min-w-0 flex-1 truncate">{item.text}</span>
                            </button>
                        )
                    })}
                </div>
            )}
        </>
    )
}

/** Region switcher at the top of the rail. Opens a list in the rail's own
 *  colours; the current region is the highlighted row. */
function RegionSwitcher({ accentColor, regionCode, permittedRegions, onChange, compact, touch }) {
    const [open, setOpen] = useState(false)
    const containerRef = useRef(null)
    const close = useCallback(() => setOpen(false), [])
    const focusFirst = useMenuKeyboard(containerRef, open, close)
    const current = permittedRegions.find((r) => regionCodeOf(r) === regionCode)

    useEffect(() => {
        if (!open) return undefined
        const handlePointer = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
        }
        document.addEventListener('mousedown', handlePointer)
        return () => document.removeEventListener('mousedown', handlePointer)
    }, [open])

    const choose = (code) => {
        setOpen(false)
        containerRef.current?.querySelector('[aria-haspopup]')?.focus()
        if (code !== regionCode) onChange({ target: { value: code } })
    }

    return (
        <div className="relative shrink-0 px-3" ref={containerRef}>
            <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={open}
                aria-label={`Region: ${current ? regionNameOf(current) : 'loading'}${compact && current ? `, ${regionCodeOf(current)}` : ''}`}
                title={current ? regionNameOf(current) : undefined}
                disabled={permittedRegions.length === 0}
                onClick={(e) => {
                    setOpen((v) => !v)
                    if (!open && e.detail === 0) focusFirst()
                }}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                        e.preventDefault()
                        setOpen(true)
                        focusFirst()
                    }
                }}
                className={`flex w-full items-center rounded-[4px] border text-left text-white cursor-pointer transition-colors duration-150 ${RAIL_FOCUS} disabled:cursor-default ${
                    open
                        ? 'border-white/25 bg-white/[0.1]'
                        : 'border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.08]'
                } ${compact ? 'h-9 justify-center overflow-hidden' : 'min-h-12 gap-3 px-3 py-1'}`}
            >
                {compact ? (
                    <span className="font-mono text-xs font-medium">{current ? regionCodeOf(current) : '···'}</span>
                ) : (
                    <>
                        <span className="flex min-w-0 flex-1 flex-col leading-tight">
                            <span className="text-xs text-white/[0.68]">Region</span>{' '}
                            <span className="break-words text-[13px] font-medium">
                                {current ? regionNameOf(current) : 'Loading…'}
                            </span>
                        </span>
                        <i className="fas fa-sort w-4 text-center text-xs text-white/[0.6]" aria-hidden="true" />
                    </>
                )}
            </button>
            {open && (
                <div
                    role="listbox"
                    aria-label="Region"
                    style={{ background: sidebarBackground(accentColor) }}
                    className={`absolute z-panel mt-1 max-h-[60vh] overflow-y-auto rounded-card border border-white/[0.16] p-1 [color-scheme:dark] shadow-modal animate-fade-in-fast motion-reduce:animate-none ${
                        compact ? 'left-full top-0 ml-2 w-56' : 'left-3 right-3 top-full'
                    }`}
                >
                    {permittedRegions.map((r) => {
                        const code = regionCodeOf(r)
                        const selected = code === regionCode
                        return (
                            <button
                                type="button"
                                role="option"
                                aria-selected={selected}
                                key={code}
                                onClick={() => choose(code)}
                                title={regionNameOf(r)}
                                className={`flex w-full items-center gap-2 rounded-[4px] px-2 py-2 text-left cursor-pointer transition-colors duration-150 ${RAIL_FOCUS} ${touch ? 'min-h-11' : 'min-h-9'} ${
                                    selected
                                        ? 'bg-white/[0.11] text-white'
                                        : 'text-white/[0.68] hover:bg-white/[0.06] hover:text-white'
                                }`}
                            >
                                <span
                                    className={`min-w-0 flex-1 break-words text-[13px] ${selected ? 'font-medium' : ''}`}
                                >
                                    {regionNameOf(r)}
                                </span>
                                <span className="font-mono text-xs text-white/[0.68]">{code}</span>
                            </button>
                        )
                    })}
                </div>
            )}
        </div>
    )
}

/** The dark left rail: region on top, grouped pages, then messages, who is online and the account.
 *  `compact` shows icons only; `onToggleCompact` adds the toggle; `onClose` is set in the drawer. */
export function SidebarContent({
    accentColor,
    compact = false,
    groupFlags,
    standaloneItems,
    visibleMenuItems,
    selectedView,
    onMenuClick,
    regionCode,
    permittedRegions,
    onRegionChange,
    combinedCount,
    onlineUsersCount,
    onShowNotifications,
    onShowOnlineUsers,
    userName,
    userInitials,
    onToggleCompact,
    onClose
}) {
    const dashboardItem = standaloneItems.find((i) => i.id === 'Dashboard')
    const otherStandalone = standaloneItems.filter((i) => i.id !== 'Dashboard')
    const loading = visibleMenuItems.length === 0
    const touch = Boolean(onClose)
    return (
        <div className="flex h-full min-h-0 flex-col text-white" style={{ background: sidebarBackground(accentColor) }}>
            {/* The logo sits in the middle of the rail; the drawer's close
                button is pinned to the right edge so it doesn't push it over. */}
            <div className={`relative flex shrink-0 items-center justify-center ${compact ? 'h-14' : 'h-16'}`}>
                <img
                    src={SRM_LOGO_URL}
                    alt="Smyrna Ready Mix"
                    width={223}
                    height={85}
                    className={compact ? 'h-auto w-10' : 'h-8 w-auto'}
                    draggable={false}
                />
                {onClose && (
                    <button
                        type="button"
                        aria-label="Close menu"
                        onClick={onClose}
                        className={`absolute right-3 inline-flex h-11 w-11 items-center justify-center rounded-[4px] text-white/[0.68] cursor-pointer transition-colors duration-150 hover:bg-white/[0.08] hover:text-white ${RAIL_FOCUS}`}
                    >
                        <i className="fas fa-times" aria-hidden="true" />
                    </button>
                )}
            </div>

            <RegionSwitcher
                accentColor={accentColor}
                regionCode={regionCode}
                permittedRegions={permittedRegions}
                onChange={onRegionChange}
                compact={compact}
                touch={touch}
            />

            <nav
                aria-label="Primary"
                className={`min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3 [color-scheme:dark] ${compact ? '[scrollbar-width:none]' : '[scrollbar-width:thin]'}`}
            >
                {loading && (
                    <div className="flex flex-col gap-2 px-1 pt-1" aria-hidden="true">
                        {[64, 88, 72, 96, 80].map((w, i) => (
                            <div
                                key={i}
                                className="h-3 rounded-[3px] bg-white/[0.1] animate-pulse motion-reduce:animate-none"
                                style={{ width: compact ? 24 : `${w}%` }}
                            />
                        ))}
                    </div>
                )}
                {dashboardItem && (
                    <SidebarItem
                        icon={ICONS.Dashboard}
                        label="Dashboard"
                        isActive={selectedView === 'Dashboard'}
                        compact={compact}
                        touch={touch}
                        onClick={() => onMenuClick('Dashboard')}
                    />
                )}
                {GROUPS.map(({ items, key, label, submenu }) =>
                    groupFlags[key] || (submenu && groupFlags[submenu.key]) ? (
                        <div key={key} className={compact ? 'mt-3 border-t border-white/[0.08] pt-3' : 'mt-4'}>
                            {!compact && <div className="px-3 pb-1 text-xs font-medium text-white/[0.6]">{label}</div>}
                            <div className="flex flex-col gap-px">
                                {items.map((id) => {
                                    const item = visibleMenuItems.find((i) => i.id === id)
                                    if (!item) return null
                                    return (
                                        <SidebarItem
                                            key={id}
                                            icon={ICONS[id]}
                                            label={item.text}
                                            isActive={selectedView === id}
                                            compact={compact}
                                            touch={touch}
                                            onClick={() => onMenuClick(id)}
                                        />
                                    )
                                })}
                                {submenu && groupFlags[submenu.key] && (
                                    <SidebarSubmenu
                                        icon={submenu.icon}
                                        label={submenu.label}
                                        items={submenu.items
                                            .map((id) => visibleMenuItems.find((i) => i.id === id))
                                            .filter(Boolean)}
                                        selectedView={selectedView}
                                        compact={compact}
                                        touch={touch}
                                        onMenuClick={onMenuClick}
                                    />
                                )}
                            </div>
                        </div>
                    ) : null
                )}
                {otherStandalone.map((item) => (
                    <SidebarItem
                        key={item.id}
                        icon={ICONS[item.id] || 'fa-circle'}
                        label={item.text}
                        isActive={selectedView === item.id}
                        compact={compact}
                        touch={touch}
                        onClick={() => onMenuClick(item.id)}
                    />
                ))}
            </nav>

            <div className="flex shrink-0 flex-col gap-px border-t border-white/[0.08] px-3 py-2">
                <SidebarItem
                    icon="fa-envelope"
                    label="Messages"
                    isActive={selectedView === 'Notifications'}
                    compact={compact}
                    touch={touch}
                    count={combinedCount}
                    onClick={onShowNotifications}
                />
                {onShowOnlineUsers && (
                    <SidebarItem
                        icon="fa-circle-dot"
                        label="Online now"
                        isActive={false}
                        compact={compact}
                        touch={touch}
                        count={onlineUsersCount}
                        countTone="success"
                        onClick={onShowOnlineUsers}
                    />
                )}
                <button
                    type="button"
                    onClick={() => onMenuClick('MyAccount')}
                    data-tutorial-target="account-nav"
                    aria-label={
                        compact ? `My account — ${[userName, userInitials].filter(Boolean).join(', ')}` : undefined
                    }
                    title={userName || 'My account'}
                    aria-current={selectedView === 'MyAccount' ? 'page' : undefined}
                    className={`flex h-11 w-full shrink-0 items-center gap-2 rounded-[4px] border-none px-2 text-left cursor-pointer transition-colors duration-150 ${RAIL_FOCUS} ${selectedView === 'MyAccount' ? 'bg-white/[0.11]' : 'bg-transparent hover:bg-white/[0.06]'}`}
                >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.12] font-mono text-xs font-medium text-white">
                        {userInitials}
                    </span>
                    {!compact && (
                        <span className="flex min-w-0 flex-col leading-tight">
                            <span className="truncate text-[13px] font-medium text-white">
                                {userName || 'My account'}
                            </span>
                            <span className="text-xs text-white/[0.68]">My account</span>
                        </span>
                    )}
                </button>
                {onToggleCompact && (
                    <SidebarItem
                        icon={compact ? 'fa-angles-right' : 'fa-angles-left'}
                        label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                        isActive={false}
                        compact={compact}
                        touch={touch}
                        onClick={onToggleCompact}
                    />
                )}
            </div>
        </div>
    )
}

/** Desktop and tablet shell: the rail on the left, the page beside it, and
 *  the footer pinned under the page rather than under the rail. */
export default function NavigationSidebar({ children, compact, footer, ...contentProps }) {
    return (
        // The rail's width is published as a custom property so screens that
        // fix themselves to the viewport (the detail views) start beside it.
        <div
            className="flex min-h-0 w-full flex-1 overflow-hidden"
            style={{ '--rail-width': compact ? '64px' : '232px', '--topbar-height': '0px' }}
        >
            <aside
                className={`z-nav flex h-full shrink-0 flex-col ${compact ? 'w-16' : 'w-[232px]'}`}
                aria-label="Navigation"
            >
                <SidebarContent compact={compact} {...contentProps} />
            </aside>
            <div className="flex min-w-0 flex-1 flex-col">
                <main
                    className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-bg-secondary"
                    data-content-scroll
                >
                    {children}
                </main>
                {footer}
            </div>
        </div>
    )
}
