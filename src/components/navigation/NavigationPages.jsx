/* eslint-disable react/forbid-dom-props */
import React, { useState } from 'react'

import {
    ADMIN_ITEMS,
    ASSET_ITEMS,
    ICONS,
    MATERIAL_LOGISTICS_ITEMS,
    PEOPLE_ITEMS,
    TOOLS_ITEMS
} from '../../constants/navigation/NavigationConstants'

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

const rowClass = (isActive) =>
    `group relative flex h-9 w-full shrink-0 cursor-pointer items-center gap-3 rounded-[4px] border-none px-3 text-left text-[13px] transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent motion-reduce:transition-none max-md:h-11 ${
        isActive
            ? "bg-bg-tertiary font-medium text-text-primary before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:bg-accent before:content-['']"
            : 'bg-transparent text-text-secondary hover:bg-bg-hover hover:text-text-primary'
    }`

/** One page. Without labels the name is the tooltip and the accessible name. */
function PageRow({ icon, indent = false, isActive, label, onClick, showLabel }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`${rowClass(isActive)} ${indent ? 'pl-10' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            aria-label={showLabel ? undefined : label}
            title={showLabel ? undefined : label}
        >
            {icon && <i className={`fas ${icon} w-4 shrink-0 text-center`} aria-hidden="true" />}
            {showLabel && <span className="min-w-0 flex-1 truncate">{label}</span>}
        </button>
    )
}

/** A row that opens a list of pages under it. Without labels it opens its first page instead. */
function PageSubmenu({ icon, items, label, onMenuClick, selectedView, showLabel }) {
    const [open, setOpen] = useState(false)
    const holdsActive = items.some((item) => item.id === selectedView)
    const expanded = showLabel && open
    return (
        <>
            <button
                type="button"
                onClick={() => (showLabel ? setOpen((value) => !value) : onMenuClick(items[0].id))}
                className={rowClass(holdsActive && !expanded)}
                aria-expanded={showLabel ? open : undefined}
                aria-label={showLabel ? undefined : label}
                title={showLabel ? undefined : label}
            >
                <i className={`fas ${icon} w-4 shrink-0 text-center`} aria-hidden="true" />
                {showLabel && (
                    <>
                        <span className="min-w-0 flex-1 truncate">{label}</span>
                        <i
                            className={`fas fa-chevron-right w-4 text-center text-xs transition-transform duration-200 ease-out motion-reduce:transition-none ${open ? 'rotate-90' : ''}`}
                            aria-hidden="true"
                        />
                    </>
                )}
            </button>
            {expanded &&
                items.map((item) => (
                    <PageRow
                        key={item.id}
                        indent
                        isActive={item.id === selectedView}
                        label={item.text}
                        onClick={() => onMenuClick(item.id)}
                        showLabel
                    />
                ))}
        </>
    )
}

/** Every page the user may open, in groups. `showLabels` is off for the icon strip; a group's
 *  heading keeps its height either way, so opening the strip moves nothing. */
export default function NavigationPages({
    groupFlags,
    onMenuClick,
    selectedView,
    showLabels,
    standaloneItems,
    visibleMenuItems
}) {
    const itemById = (id) => visibleMenuItems.find((item) => item.id === id)
    const row = (item) => (
        <PageRow
            key={item.id}
            icon={ICONS[item.id] || 'fa-circle'}
            isActive={selectedView === item.id}
            label={item.text}
            onClick={() => onMenuClick(item.id)}
            showLabel={showLabels}
        />
    )
    if (visibleMenuItems.length === 0) {
        return (
            <div className="flex flex-col gap-2 p-1" aria-hidden="true">
                {[64, 88, 72, 96, 80].map((width) => (
                    <div
                        key={width}
                        className="h-3 animate-pulse rounded-[3px] bg-bg-tertiary motion-reduce:animate-none"
                        style={{ width: showLabels ? `${width}%` : 24 }}
                    />
                ))}
            </div>
        )
    }
    return (
        <>
            {standaloneItems.filter((item) => item.id === 'Dashboard').map(row)}
            {GROUPS.map(({ items, key, label, submenu }) => {
                const submenuItems =
                    submenu && groupFlags[submenu.key] ? submenu.items.map(itemById).filter(Boolean) : []
                if (!groupFlags[key] && submenuItems.length === 0) return null
                return (
                    <div key={key} className="flex flex-col gap-px">
                        <div className="flex h-7 shrink-0 items-end px-3 pb-1 text-xs font-medium text-text-secondary">
                            {showLabels ? label : <span className="mb-1 h-px w-4 bg-border-medium" />}
                        </div>
                        {items.map(itemById).filter(Boolean).map(row)}
                        {submenuItems.length > 0 && (
                            <PageSubmenu
                                icon={submenu.icon}
                                items={submenuItems}
                                label={submenu.label}
                                onMenuClick={onMenuClick}
                                selectedView={selectedView}
                                showLabel={showLabels}
                            />
                        )}
                    </div>
                )
            })}
            {standaloneItems.filter((item) => item.id !== 'Dashboard').map(row)}
        </>
    )
}
