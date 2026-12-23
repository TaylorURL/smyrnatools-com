import React from 'react'

import { SRM_LOGO_URL } from '../../constants/media/MediaURLConstants'
import { BAR_FOCUS } from '../../constants/navigation/NavigationConstants'
import CountBubble from '../badges/CountBubble'
import NavigationRegionSwitcher from './NavigationRegionSwitcher'

const BAR_BUTTON = `relative inline-flex h-9 min-w-9 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[4px] border-none px-3 text-[13px] text-white transition-colors duration-150 max-md:h-11 max-md:min-w-11 ${BAR_FOCUS}`

/** The navy bar across the top: menu button, logo and region on the left; messages, who is online
 *  and the account on the right. Phones leave out what their bottom bar has. */
export default function NavigationTopBar({
    combinedCount,
    menuOpen,
    onMenuClick,
    onRegionChange,
    onShowNotifications,
    onShowOnlineUsers,
    onToggleMenu,
    onlineUsersCount,
    permittedRegions,
    regionCode,
    selectedView,
    userInitials,
    userName
}) {
    const onAccount = selectedView === 'MyAccount'
    const onMessages = selectedView === 'Notifications'
    return (
        <header className="relative z-nav flex h-12 shrink-0 items-center gap-1 bg-brand-navy pr-2 text-white md:pr-4">
            {onToggleMenu && (
                <button
                    type="button"
                    aria-label={menuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={menuOpen}
                    aria-controls="navigation-pages"
                    onClick={onToggleMenu}
                    className={`inline-flex h-12 w-14 shrink-0 cursor-pointer items-center justify-center border-none bg-transparent text-white transition-colors duration-150 hover:bg-white/[0.08] ${BAR_FOCUS}`}
                >
                    <i className={`fas ${menuOpen ? 'fa-times' : 'fa-bars'}`} aria-hidden="true" />
                </button>
            )}
            <img
                src={SRM_LOGO_URL}
                alt="Smyrna Ready Mix"
                width={223}
                height={85}
                className="h-7 w-auto shrink-0 max-md:ml-3 md:ml-1 md:mr-3"
                draggable={false}
            />
            <NavigationRegionSwitcher
                regionCode={regionCode}
                permittedRegions={permittedRegions}
                onChange={onRegionChange}
            />
            <div className="min-w-0 flex-1" />
            {onShowNotifications && (
                <button
                    type="button"
                    aria-label={combinedCount > 0 ? `Messages ${combinedCount} unread` : 'Messages'}
                    aria-current={onMessages ? 'page' : undefined}
                    onClick={onShowNotifications}
                    className={`${BAR_BUTTON} ${onMessages ? 'bg-white/[0.14]' : 'bg-transparent hover:bg-white/[0.08]'}`}
                >
                    <i className="fas fa-envelope" aria-hidden="true" />
                    <span className="max-lg:hidden">Messages</span>{' '}
                    <CountBubble count={combinedCount} ring="ring-transparent" />
                </button>
            )}
            {onShowOnlineUsers && (
                <button
                    type="button"
                    aria-label={`${onlineUsersCount} Online Now`}
                    title="Online Now"
                    onClick={onShowOnlineUsers}
                    className={`${BAR_BUTTON} bg-transparent hover:bg-white/[0.08]`}
                >
                    <i className="fas fa-users" aria-hidden="true" />
                    <span className="tabular-nums">
                        {onlineUsersCount}
                        <span className="max-lg:hidden"> Online</span>
                    </span>
                </button>
            )}
            <button
                type="button"
                onClick={() => onMenuClick('MyAccount')}
                data-tutorial-target="account-nav"
                aria-label={`${[userInitials, userName].filter(Boolean).join(' ')}, My Account`}
                title={userName || 'My Account'}
                aria-current={onAccount ? 'page' : undefined}
                className={`${BAR_BUTTON} max-md:px-2 ${onAccount ? 'bg-white/[0.14]' : 'bg-transparent hover:bg-white/[0.08]'}`}
            >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.18] font-mono text-xs font-medium">
                    {userInitials}
                </span>{' '}
                <span className="max-w-40 truncate max-lg:hidden">{userName || 'My Account'}</span>
            </button>
        </header>
    )
}
