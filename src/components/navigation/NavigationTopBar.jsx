import React from 'react'

import { SRM_LOGO_URL } from '../../constants/media/MediaURLConstants'
import CountBubble from '../badges/CountBubble'
import RegionSwitcher from './RegionSwitcher'

const BAR_BUTTON =
    'relative inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[4px] border-none bg-transparent px-2 text-[13px] text-text-secondary transition-colors duration-150 hover:bg-bg-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'

/** The page draws its title into `titleRef`. Until it does, and on a record, which has a heading of
 *  its own, the name of the page in the menu stands there. */
function BarTitle({ fallback, titleRef }) {
    return (
        <div className="flex min-w-0 flex-1 items-baseline">
            <div ref={titleRef} className="flex min-w-0 items-baseline gap-3 [&:not(:empty)+span]:hidden" />
            <span className="truncate font-heading text-[20px] font-semibold leading-tight max-md:text-[15px]">
                {fallback}
            </span>
        </div>
    )
}

/** The bar over every page from 768px: the page's title, then the region, who is online, messages
 *  and the account. */
export function NavigationTopBar({
    combinedCount,
    fallbackTitle,
    onMenuClick,
    onRegionChange,
    onShowNotifications,
    onShowOnlineUsers,
    onlineUsersCount,
    permittedRegions,
    regionCode,
    selectedView,
    titleRef,
    userInitials,
    userName
}) {
    return (
        <div className="z-nav flex h-[52px] shrink-0 items-center gap-2 border-b border-border-light bg-bg-primary px-4 text-text-primary md:px-6">
            <BarTitle fallback={fallbackTitle} titleRef={titleRef} />
            <RegionSwitcher regionCode={regionCode} permittedRegions={permittedRegions} onChange={onRegionChange} />
            <button
                type="button"
                className={BAR_BUTTON}
                onClick={onShowOnlineUsers}
                aria-label={`${onlineUsersCount} Online`}
                title="Online Now"
            >
                <span className="h-2 w-2 rounded-full bg-status-active" aria-hidden="true" />
                <span className="tabular-nums">{onlineUsersCount}</span> <span className="max-lg:hidden">Online</span>
            </button>
            <button
                type="button"
                className={`${BAR_BUTTON} min-w-9 ${selectedView === 'Notifications' ? 'bg-bg-tertiary text-text-primary' : ''}`}
                onClick={onShowNotifications}
                aria-label={combinedCount > 0 ? `Messages ${combinedCount} unread` : 'Messages'}
                title="Messages"
            >
                <i className="fas fa-envelope" aria-hidden="true" />
                <span className="max-xl:hidden">Messages</span> <CountBubble count={combinedCount} />
            </button>
            <button
                type="button"
                onClick={() => onMenuClick('MyAccount')}
                data-tutorial-target="account-nav"
                title="My Account"
                aria-current={selectedView === 'MyAccount' ? 'page' : undefined}
                className={`${BAR_BUTTON} min-w-9 ${selectedView === 'MyAccount' ? 'bg-bg-tertiary text-text-primary' : ''}`}
            >
                <span
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-srm-navy text-xs font-medium text-white"
                    aria-hidden="true"
                >
                    {userInitials}
                </span>
                <span className="max-w-40 truncate max-xl:sr-only">{userName || 'My Account'}</span>
            </button>
        </div>
    )
}

/** The phone's bar: the logo, the page's title and messages. The rest is in the menu. */
export function NavigationPhoneTopBar({ combinedCount, fallbackTitle, onMenuClick, titleRef }) {
    return (
        <div className="z-nav flex h-12 shrink-0 items-center gap-3 bg-srm-navy pl-4 pr-1 text-white">
            <img className="h-6 w-auto" src={SRM_LOGO_URL} alt="Smyrna Ready Mix" width={223} height={85} />
            <BarTitle fallback={fallbackTitle} titleRef={titleRef} />
            <button
                type="button"
                aria-label={combinedCount > 0 ? `Messages ${combinedCount} unread` : 'Messages'}
                onClick={() => onMenuClick('Notifications')}
                className="relative inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-white transition-colors duration-150 active:bg-white/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/[0.8]"
            >
                <i className="fas fa-envelope" aria-hidden="true" />
                <CountBubble
                    count={combinedCount}
                    size="sm"
                    ring="ring-transparent"
                    className="absolute right-1 top-1"
                />
            </button>
        </div>
    )
}
