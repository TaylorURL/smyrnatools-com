/* eslint-disable react/forbid-dom-props */
import React, { useEffect } from 'react'

import { ICONS, PHONE_BAR_ITEMS } from '../../constants/navigation/NavigationConstants'
import CountBubble from '../badges/CountBubble'
import NavigationPages from './NavigationPages'
import NavigationTopBar from './NavigationTopBar'

/** How many pages fit in the bar beside Messages and Menu. */
const PAGES_IN_BAR = 3

/** One button of the bottom bar: an icon over its name. */
function BarButton({ count = 0, icon, isActive, label, ...rest }) {
    return (
        <button
            type="button"
            {...rest}
            className={`relative flex h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-none bg-transparent px-1 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                isActive
                    ? "font-medium text-text-primary before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:bg-accent before:content-['']"
                    : 'text-text-secondary'
            }`}
        >
            <span className="relative">
                <i className={`fas ${icon} text-base`} aria-hidden="true" />
                <CountBubble count={count} size="sm" className="absolute -right-3 -top-1" />
            </span>{' '}
            <span className="max-w-full truncate">{label}</span>
        </button>
    )
}

/** Phone shell: the navy bar with region and account on top, the page, and a bottom bar with the
 *  main pages, messages and a menu of every page. Both bars stay in reach while the menu is open. */
export default function NavigationMobile({ children, mobileMenuOpen, setMobileMenuOpen, ...navProps }) {
    const { combinedCount = 0, groupFlags, onMenuClick, selectedView, standaloneItems, visibleMenuItems } = navProps

    useEffect(() => {
        if (!mobileMenuOpen) return undefined
        const handleKey = (e) => {
            if (e.key === 'Escape') setMobileMenuOpen(false)
        }
        document.addEventListener('keydown', handleKey)
        return () => document.removeEventListener('keydown', handleKey)
    }, [mobileMenuOpen, setMobileMenuOpen])

    const barItems = PHONE_BAR_ITEMS.map((id) => visibleMenuItems.find((item) => item.id === id))
        .filter(Boolean)
        .slice(0, PAGES_IN_BAR)
    const inBar = selectedView === 'Notifications' || barItems.some((item) => item.id === selectedView)

    return (
        <div
            className="flex min-h-0 w-full flex-1 flex-col"
            style={{
                '--bottombar-height': 'calc(56px + env(safe-area-inset-bottom, 0px))',
                '--rail-width': '0px',
                '--topbar-height': '48px'
            }}
        >
            <NavigationTopBar {...navProps} />
            <main
                className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-bg-secondary"
                data-content-scroll
            >
                {children}
            </main>
            {mobileMenuOpen && (
                <div
                    id="mobile-nav-drawer"
                    role="dialog"
                    aria-label="Navigation"
                    className="fixed inset-x-0 bottom-[var(--bottombar-height)] top-[var(--topbar-height)] z-drawer flex animate-fade-in-fast flex-col justify-end bg-[var(--scrim)] motion-reduce:animate-none"
                    onClick={() => setMobileMenuOpen(false)}
                >
                    <nav
                        aria-label="Primary"
                        className="flex max-h-full flex-col gap-px overflow-y-auto rounded-t-modal bg-bg-primary p-3"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <NavigationPages
                            groupFlags={groupFlags}
                            onMenuClick={onMenuClick}
                            selectedView={selectedView}
                            showLabels
                            standaloneItems={standaloneItems}
                            visibleMenuItems={visibleMenuItems}
                        />
                    </nav>
                </div>
            )}
            <div className="z-nav flex shrink-0 border-t border-border-light bg-bg-primary pb-[env(safe-area-inset-bottom,0px)]">
                {barItems.map((item) => (
                    <BarButton
                        key={item.id}
                        icon={ICONS[item.id]}
                        isActive={!mobileMenuOpen && selectedView === item.id}
                        label={item.text}
                        aria-current={selectedView === item.id ? 'page' : undefined}
                        onClick={() => onMenuClick(item.id)}
                    />
                ))}
                <BarButton
                    count={combinedCount}
                    icon="fa-envelope"
                    isActive={!mobileMenuOpen && selectedView === 'Notifications'}
                    label="Messages"
                    aria-current={selectedView === 'Notifications' ? 'page' : undefined}
                    aria-label={combinedCount > 0 ? `${combinedCount} Messages unread` : 'Messages'}
                    onClick={() => onMenuClick('Notifications')}
                />
                <BarButton
                    icon={mobileMenuOpen ? 'fa-times' : 'fa-bars'}
                    isActive={mobileMenuOpen || !inBar}
                    label={mobileMenuOpen ? 'Close' : 'Menu'}
                    aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                    aria-expanded={mobileMenuOpen}
                    aria-controls="mobile-nav-drawer"
                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                />
            </div>
        </div>
    )
}
