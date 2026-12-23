/* eslint-disable react/forbid-dom-props */
import React, { useEffect, useState } from 'react'
import ReactDOM from 'react-dom'

import { SRM_LOGO_URL } from '../../constants/media/MediaURLConstants'
import CountBubble from '../badges/CountBubble'
import { BAR_FOCUS } from './NavigationMenu'
import RegionSwitcher from './RegionSwitcher'

const BAR_BUTTON = `relative inline-flex h-11 w-11 items-center justify-center rounded-[4px] border-none bg-transparent text-white transition-colors duration-150 hover:bg-white/[0.08] active:bg-white/[0.14] ${BAR_FOCUS}`

const rowClass = (isActive) =>
    `flex min-h-11 w-full min-w-0 items-center gap-3 rounded-[4px] border-none px-3 text-left text-[14px] text-white transition-colors duration-150 active:bg-white/[0.16] ${BAR_FOCUS} ${isActive ? 'bg-white/[0.16] font-medium' : 'bg-transparent'}`

function Logo() {
    return (
        <img
            className="h-7 w-auto"
            src={SRM_LOGO_URL}
            alt="Smyrna Ready Mix"
            width={223}
            height={85}
            draggable={false}
        />
    )
}

/** One page in the phone menu. */
function MenuRow({ children, icon, isActive, label, ...buttonProps }) {
    return (
        <button
            type="button"
            className={rowClass(isActive)}
            aria-current={isActive ? 'page' : undefined}
            {...buttonProps}
        >
            <i className={`fas ${icon} w-4 shrink-0 text-center text-white/70`} aria-hidden="true" />
            <span className="min-w-0 flex-1">{label}</span>
            {children}
        </button>
    )
}

/** A group of pages, two across under its name. One that starts closed has its name as the button
 *  that opens it. */
function MenuGroup({ collapsed, icon, label, onSelect, pages, selectedView }) {
    const [open, setOpen] = useState(!collapsed)
    return (
        <section className="border-t border-white/[0.14] pt-2" aria-label={label}>
            {collapsed ? (
                <MenuRow icon={icon} label={label} aria-expanded={open} onClick={() => setOpen(!open)}>
                    <i
                        className={`fas fa-chevron-down text-xs text-white/70 transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                    />
                </MenuRow>
            ) : (
                <h2 className="m-0 px-3 pb-1 font-sans text-xs font-medium text-white/70">{label}</h2>
            )}
            {open && (
                <div className="grid grid-cols-2 gap-x-2">
                    {pages.map((page) => (
                        <MenuRow
                            key={page.id}
                            icon={page.icon}
                            isActive={page.id === selectedView}
                            label={page.label}
                            onClick={() => onSelect(page.id)}
                        />
                    ))}
                </div>
            )}
        </section>
    )
}

/** Phone shell: the bar with the menu button, the logo and messages, and a menu that fills the
 *  screen. */
export default function NavigationMobile({
    children,
    combinedCount,
    entries,
    mobileMenuOpen,
    onRegionChange,
    onSelect,
    permittedRegions,
    regionCode,
    selectedView,
    setMobileMenuOpen,
    userInitials,
    userName
}) {
    // The menu covers the bar, and with it the button that opened it, so Escape and the menu's own
    // close button are the ways back out.
    useEffect(() => {
        if (!mobileMenuOpen) return undefined
        const handleKey = (e) => {
            if (e.key === 'Escape') setMobileMenuOpen(false)
        }
        document.addEventListener('keydown', handleKey)
        return () => document.removeEventListener('keydown', handleKey)
    }, [mobileMenuOpen, setMobileMenuOpen])

    const messagesLabel = combinedCount > 0 ? `Messages ${combinedCount} unread` : 'Messages'
    const links = entries.filter((entry) => !entry.pages)
    const groups = entries.filter((entry) => entry.pages)

    const menu = (
        <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="fixed inset-0 z-drawer flex flex-col bg-brand-navy text-white animate-fade-in-fast motion-reduce:animate-none"
        >
            <div className="flex h-14 shrink-0 items-center justify-between px-1">
                <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setMobileMenuOpen(false)}
                    className={BAR_BUTTON}
                >
                    <i className="fas fa-times" aria-hidden="true" />
                </button>
                <Logo />
                <span className="w-11" aria-hidden="true" />
            </div>
            <div className="shrink-0 px-4 pb-3">
                <RegionSwitcher
                    onChange={onRegionChange}
                    permittedRegions={permittedRegions}
                    regionCode={regionCode}
                    touch
                />
            </div>
            <nav aria-label="Primary" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-4">
                <div className="grid grid-cols-2 gap-x-2">
                    {links.map((link) => (
                        <MenuRow
                            key={link.id}
                            icon={link.icon}
                            isActive={selectedView === link.id}
                            label={link.label}
                            onClick={() => onSelect(link.id)}
                        />
                    ))}
                </div>
                {groups.map((group) => (
                    <MenuGroup key={group.label} {...group} onSelect={onSelect} selectedView={selectedView} />
                ))}
            </nav>
            <div className="grid shrink-0 grid-cols-2 gap-x-2 border-t border-white/[0.14] px-4 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] pt-2">
                <button
                    type="button"
                    onClick={() => onSelect('MyAccount')}
                    data-tutorial-target="account-nav"
                    aria-current={selectedView === 'MyAccount' ? 'page' : undefined}
                    className={rowClass(selectedView === 'MyAccount')}
                >
                    <span className="-ml-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.16] text-xs font-medium">
                        {userInitials}
                    </span>
                    <span className="flex min-w-0 flex-col leading-tight">
                        <span className="truncate">{userName || 'My Account'}</span>
                        <span className="text-xs font-normal text-white/70">My Account</span>
                    </span>
                </button>
                <MenuRow
                    icon="fa-envelope"
                    isActive={selectedView === 'Notifications'}
                    label="Messages"
                    aria-label={messagesLabel}
                    onClick={() => onSelect('Notifications')}
                >
                    <CountBubble count={combinedCount} ring="ring-transparent" />
                </MenuRow>
            </div>
        </div>
    )

    return (
        <div
            className="flex min-h-0 w-full flex-1 flex-col"
            style={{ '--rail-width': '0px', '--topbar-height': '56px' }}
        >
            <header className="sticky top-0 z-nav flex h-14 shrink-0 items-center justify-between bg-brand-navy px-1">
                <button
                    type="button"
                    aria-label="Open menu"
                    aria-expanded={mobileMenuOpen}
                    aria-controls={mobileMenuOpen ? 'mobile-nav-drawer' : undefined}
                    className={BAR_BUTTON}
                    onClick={() => setMobileMenuOpen(true)}
                >
                    <i className="fas fa-bars" aria-hidden="true" />
                </button>
                <Logo />
                <button
                    type="button"
                    aria-label={messagesLabel}
                    onClick={() => onSelect('Notifications')}
                    className={BAR_BUTTON}
                >
                    <i className="fas fa-envelope" aria-hidden="true" />
                    <CountBubble
                        count={combinedCount}
                        size="sm"
                        ring="ring-transparent"
                        className="absolute right-1 top-1"
                    />
                </button>
            </header>
            {mobileMenuOpen && ReactDOM.createPortal(menu, document.body)}
            <main
                className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-bg-secondary"
                data-content-scroll
            >
                {children}
            </main>
        </div>
    )
}
