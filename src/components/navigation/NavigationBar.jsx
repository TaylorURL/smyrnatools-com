/* eslint-disable react/forbid-dom-props */
import React from 'react'

import { SRM_LOGO_URL } from '../../constants/media/MediaURLConstants'
import CountBubble from '../badges/CountBubble'
import NavigationMenu, { BAR_FOCUS, barItemClass } from './NavigationMenu'
import RegionSwitcher from './RegionSwitcher'

/** Messages or Online Now: an icon with its count. */
function BarIcon({ count, icon, isActive = false, label, onClick, tone }) {
    return (
        <button
            type="button"
            onClick={onClick}
            // The spoken count matches the bubble, which stops at 9.
            aria-label={count > 0 ? `${label}, ${count > 9 ? '9+' : count}` : label}
            aria-current={isActive ? 'page' : undefined}
            title={label}
            className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border-none text-white transition-colors duration-150 hover:bg-white/[0.08] ${BAR_FOCUS} ${isActive ? 'bg-white/[0.12]' : 'bg-transparent'}`}
        >
            <i className={`fas ${icon}`} aria-hidden="true" />
            <CountBubble
                count={count}
                size="sm"
                tone={tone}
                ring="ring-brand-navy"
                className="absolute -right-0.5 -top-0.5"
            />
        </button>
    )
}

/** Desktop and tablet shell: the bar across the top, the page under it at full width, then the
 *  footer. `compact` turns the menus into icons; `narrow` shortens only the region and account. */
export default function NavigationBar({
    children,
    combinedCount,
    compact,
    entries,
    footer,
    narrow,
    onlineUsersCount,
    onRegionChange,
    onSelect,
    onShowNotifications,
    onShowOnlineUsers,
    permittedRegions,
    regionCode,
    selectedView,
    userInitials,
    userName
}) {
    const isAccount = selectedView === 'MyAccount'
    return (
        // Pages that fix themselves to the window, like a record, start under the bar.
        <div
            className="flex min-h-0 w-full flex-1 flex-col"
            style={{ '--rail-width': '0px', '--topbar-height': '56px' }}
        >
            <header className="relative z-nav flex h-14 shrink-0 items-center gap-4 bg-brand-navy px-4 text-white md:px-6 lg:gap-6">
                <img
                    src={SRM_LOGO_URL}
                    alt="Smyrna Ready Mix"
                    width={223}
                    height={85}
                    className="h-8 w-auto shrink-0"
                    draggable={false}
                />
                <nav aria-label="Primary" className="flex min-w-0 flex-1 items-center">
                    {entries.length === 0 &&
                        ['w-20', 'w-16', 'w-20', 'w-12'].map((width, index) => (
                            <span
                                key={index}
                                className={`mx-3 h-3 animate-pulse rounded-[3px] bg-white/[0.14] motion-reduce:animate-none ${width}`}
                                aria-hidden="true"
                            />
                        ))}
                    {entries.map((entry) =>
                        entry.pages ? (
                            <NavigationMenu
                                key={entry.label}
                                {...entry}
                                compact={compact}
                                onSelect={onSelect}
                                selectedView={selectedView}
                            />
                        ) : (
                            <button
                                key={entry.id}
                                type="button"
                                onClick={() => onSelect(entry.id)}
                                aria-current={selectedView === entry.id ? 'page' : undefined}
                                aria-label={compact ? entry.label : undefined}
                                title={compact ? entry.label : undefined}
                                className={barItemClass(selectedView === entry.id, compact)}
                            >
                                {compact ? <i className={`fas ${entry.icon}`} aria-hidden="true" /> : entry.label}
                            </button>
                        )
                    )}
                </nav>
                <div className="flex shrink-0 items-center gap-1 lg:gap-2">
                    <RegionSwitcher
                        compact={compact || narrow}
                        onChange={onRegionChange}
                        permittedRegions={permittedRegions}
                        regionCode={regionCode}
                    />
                    <BarIcon
                        count={combinedCount}
                        icon="fa-envelope"
                        isActive={selectedView === 'Notifications'}
                        label="Messages"
                        onClick={onShowNotifications}
                    />
                    <BarIcon
                        count={onlineUsersCount}
                        icon="fa-user-group"
                        label="Online Now"
                        onClick={onShowOnlineUsers}
                        tone="success"
                    />
                    <button
                        type="button"
                        onClick={() => onSelect('MyAccount')}
                        data-tutorial-target="account-nav"
                        aria-label={[userName, 'My Account'].filter(Boolean).join(', ')}
                        title={userName || 'My Account'}
                        aria-current={isAccount ? 'page' : undefined}
                        className={`flex h-9 items-center gap-2 rounded-[4px] border-none px-1 text-[13px] text-white transition-colors duration-150 hover:bg-white/[0.08] ${BAR_FOCUS} ${isAccount ? 'bg-white/[0.12]' : 'bg-transparent'}`}
                    >
                        <span
                            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.16] text-xs font-medium"
                            aria-hidden="true"
                        >
                            {userInitials}
                        </span>
                        {!compact && !narrow && (
                            <span className="hidden max-w-40 truncate pr-1 xl:inline">{userName || 'My Account'}</span>
                        )}
                    </button>
                </div>
            </header>
            <main
                className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-bg-secondary"
                data-content-scroll
            >
                {children}
            </main>
            {footer}
        </div>
    )
}
