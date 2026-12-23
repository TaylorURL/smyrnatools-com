/* eslint-disable react/forbid-dom-props */
import React, { useEffect, useRef } from 'react'
import ReactDOM from 'react-dom'

import { ICONS, NAVIGATION_GROUPS, PHONE_BAR_ITEMS } from '../../constants/navigation/NavigationConstants'
import { NavigationPhoneTopBar } from './NavigationTopBar'
import RegionSwitcher from './RegionSwitcher'

const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent'
const PHONE_BAR_SIZE = 5

const tabClass = (isActive) =>
    `relative flex h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-none bg-transparent px-0 text-[12px] leading-none transition-colors duration-150 active:bg-bg-tertiary ${FOCUS} ${
        isActive
            ? 'font-medium text-text-primary after:absolute after:inset-x-2 after:top-0 after:h-[3px] after:bg-[color:var(--srm-navy-mark)] after:content-[""]'
            : 'text-text-secondary'
    }`

/** Every page, the region and the account, in a sheet over the page. */
function PhoneMenu({
    onClose,
    onMenuClick,
    onRegionChange,
    permittedRegions,
    regionCode,
    selectedView,
    userInitials,
    userName,
    visibleMenuItems
}) {
    const sheetRef = useRef(null)

    useEffect(() => {
        const opener = document.activeElement
        sheetRef.current.focus()
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', handleKey)
        return () => {
            document.removeEventListener('keydown', handleKey)
            opener?.focus?.()
        }
    }, [onClose])

    const row = (isActive) =>
        `flex h-11 w-full min-w-0 cursor-pointer items-center gap-3 rounded-[4px] border-none px-3 text-left text-[13px] text-text-primary transition-colors duration-150 active:bg-bg-hover ${FOCUS} ${isActive ? 'bg-bg-tertiary font-medium' : 'bg-transparent'}`

    return (
        <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="fixed inset-0 z-drawer flex animate-fade-in-fast flex-col justify-end bg-[var(--scrim)] motion-reduce:animate-none"
            onClick={onClose}
        >
            <div
                ref={sheetRef}
                tabIndex={-1}
                className="flex max-h-[88dvh] animate-slide-up flex-col rounded-t-modal bg-bg-primary shadow-modal focus-visible:outline-none"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex shrink-0 items-center gap-2 border-b border-border-light py-2 pl-4 pr-1">
                    <RegionSwitcher
                        regionCode={regionCode}
                        permittedRegions={permittedRegions}
                        onChange={onRegionChange}
                        touch
                    />
                    <button
                        type="button"
                        aria-label="Close menu"
                        onClick={onClose}
                        className={`inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-none bg-transparent text-text-secondary ${FOCUS}`}
                    >
                        <i className="fas fa-times" aria-hidden="true" />
                    </button>
                </div>
                <nav aria-label="All Pages" className="min-h-0 flex-1 overflow-y-auto px-1 pb-2">
                    {NAVIGATION_GROUPS.map((ids) => {
                        const items = ids.map((id) => visibleMenuItems.find((item) => item.id === id)).filter(Boolean)
                        if (items.length === 0) return null
                        return (
                            <div
                                key={ids[0]}
                                className="grid grid-cols-2 border-b border-border-light py-1 last:border-b-0"
                            >
                                {items.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className={row(selectedView === item.id)}
                                        aria-current={selectedView === item.id ? 'page' : undefined}
                                        onClick={() => onMenuClick(item.id)}
                                    >
                                        <i
                                            className={`fas ${ICONS[item.id]} w-4 text-center text-text-secondary`}
                                            aria-hidden="true"
                                        />
                                        <span className="truncate">
                                            {item.id.startsWith('Logistics ') ? `Materials ${item.text}` : item.text}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )
                    })}
                </nav>
                <div className="shrink-0 border-t border-border-light px-1 pb-[calc(0.25rem+env(safe-area-inset-bottom,0px))] pt-1">
                    <button
                        type="button"
                        onClick={() => onMenuClick('MyAccount')}
                        data-tutorial-target="account-nav"
                        aria-current={selectedView === 'MyAccount' ? 'page' : undefined}
                        className={row(selectedView === 'MyAccount')}
                    >
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-srm-navy text-xs font-medium text-white">
                            {userInitials}
                        </span>
                        <span className="min-w-0 truncate">{userName || 'My Account'}</span>
                        <span className="ml-auto text-xs text-text-secondary">My Account</span>
                    </button>
                </div>
            </div>
        </div>
    )
}

/** Phone shell: a short bar with the page's title, the page, and the five most used pages along the
 *  bottom with a menu for the rest. */
export default function NavigationMobile({
    children,
    combinedCount,
    fallbackTitle,
    mobileMenuOpen,
    onCloseMenu,
    onOpenMenu,
    titleRef,
    ...menuProps
}) {
    const { onMenuClick, selectedView, visibleMenuItems } = menuProps
    const barItems = PHONE_BAR_ITEMS.map((id) => visibleMenuItems.find((item) => item.id === id))
        .filter(Boolean)
        .slice(0, PHONE_BAR_SIZE)

    return (
        <div
            className="flex min-h-0 w-full flex-1 flex-col"
            style={{ '--rail-width': '0px', '--topbar-height': '48px' }}
        >
            <NavigationPhoneTopBar
                combinedCount={combinedCount}
                fallbackTitle={fallbackTitle}
                onMenuClick={onMenuClick}
                titleRef={titleRef}
            />
            <main
                className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-bg-secondary"
                data-content-scroll
            >
                {children}
            </main>
            <nav
                aria-label="Primary"
                className="flex shrink-0 border-t border-border-medium bg-bg-primary pb-[env(safe-area-inset-bottom,0px)]"
            >
                {barItems.map((item) => (
                    <button
                        key={item.id}
                        type="button"
                        className={tabClass(selectedView === item.id)}
                        aria-current={selectedView === item.id ? 'page' : undefined}
                        onClick={() => onMenuClick(item.id)}
                    >
                        <i className={`fas ${ICONS[item.id]} text-[15px]`} aria-hidden="true" />
                        <span>{item.text}</span>
                    </button>
                ))}
                <button
                    type="button"
                    aria-expanded={mobileMenuOpen}
                    aria-controls="mobile-nav-drawer"
                    className={tabClass(false)}
                    onClick={onOpenMenu}
                >
                    <i className="fas fa-bars text-[15px]" role="img" aria-label="Open menu" />
                    <span>More</span>
                </button>
            </nav>
            {mobileMenuOpen && ReactDOM.createPortal(<PhoneMenu {...menuProps} onClose={onCloseMenu} />, document.body)}
        </div>
    )
}
