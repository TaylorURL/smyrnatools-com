import React, { useMemo, useState } from 'react'

import { ICONS, NAVIGATION_GROUPS } from '../../constants/navigation/NavigationConstants'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import { useIsTablet } from '../../hooks/devices/useIsTablet'
import { useSharedMessages } from '../../hooks/messages/useSharedMessages'
import { useOnlineUsersCount } from '../../hooks/navigation/useOnlineUsersCount'
import { usePermittedRegions } from '../../hooks/navigation/usePermittedRegions'
import { useVisibleMenuItems } from '../../hooks/navigation/useVisibleMenuItems'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { useAccentColor } from '../../hooks/themes/useAccentColor'
import NotificationsModal from '../messages/NotificationsModal'
import OnlineUsersModal from '../presence/OnlineUsersModal'
import NavigationBar from './NavigationBar'
import NavigationMobile from './NavigationMobile'

/** Computes the two-character avatar initials from a user's display name. */
const computeUserInitials = (userName) => {
    if (!userName) return '?'
    return userName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
}

/** Turns the pages a person may open into what the bar shows: links for the pages on their own, then
 *  a menu for each group that has any. */
const buildEntries = (menuItems) => {
    const toPage = ({ id, text }) => ({ icon: ICONS[id] || 'fa-circle', id, label: text })
    const grouped = NAVIGATION_GROUPS.flatMap((group) => group.items)
    const links = menuItems.filter((item) => !grouped.includes(item.id)).map(toPage)
    const menus = NAVIGATION_GROUPS.map(({ items, ...group }) => ({
        ...group,
        pages: items
            .map((id) => menuItems.find((item) => item.id === id))
            .filter(Boolean)
            .map(toPage)
    })).filter((group) => group.pages.length > 0)
    return [...links, ...menus]
}

/** App navigation: a bar across the top with a menu per group, in icons with "Compact" (stored as
 *  `two_level_tabs`), and on phones a bar whose menu fills the screen. */
export default function Navigation({
    selectedView,
    onSelectView,
    children,
    footer = null,
    userName = '',
    userId = null,
    ..._rest
}) {
    const { preferences, updatePreferences } = usePreferences()
    const isCompactPreference = (preferences.navStyle || 'top_bar_basic') === 'two_level_tabs'

    const [showNotifications, setShowNotifications] = useState(false)
    const [notificationsAnchor, setNotificationsAnchor] = useState(undefined)
    const [showOnlineUsers, setShowOnlineUsers] = useState(false)
    const [onlineUsersAnchor, setOnlineUsersAnchor] = useState(undefined)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

    const isMobile = useIsMobile()
    const isTablet = useIsTablet()
    useAccentColor()

    const regionType = preferences.selectedRegion?.type
    const regionCode = preferences.selectedRegion?.code

    const messagesHook = useSharedMessages()
    const combinedCount = messagesHook.unreadCount || 0
    const onlineUsersCount = useOnlineUsersCount()
    const permittedRegions = usePermittedRegions(userId, regionCode, updatePreferences)
    const visibleMenuItems = useVisibleMenuItems(userId, regionType, regionCode)

    const entries = useMemo(() => buildEntries(visibleMenuItems), [visibleMenuItems])
    const userInitials = useMemo(() => computeUserInitials(userName), [userName])

    const handleMenuClick = (id) => {
        onSelectView(id)
        setMobileMenuOpen(false)
    }

    const handleRegionChange = (e) => {
        const code = e.target.value
        if (!code) return
        const r = permittedRegions.find((x) => (x.regionCode || x.region_code) === code)
        if (!r) return
        const newRegion = {
            code: r.regionCode || r.region_code,
            name: r.regionName || r.region_name || '',
            type: r.type || r.region_type || ''
        }
        updatePreferences('selectedRegion', newRegion)
        window.dispatchEvent(new CustomEvent('region-changed', { detail: newRegion }))
    }

    // Messages and Online Now open under their button, 24rem wide and inside the window.
    const anchorBelow = (el) => {
        const { bottom, right } = el.getBoundingClientRect()
        return {
            maxHeight: `min(76vh, 100vh - ${bottom + 16}px)`,
            right: `max(8px, min(${window.innerWidth - right}px, 100vw - 24rem - 8px))`,
            top: bottom + 8
        }
    }

    const handleShowNotifications = (e) => {
        setNotificationsAnchor(anchorBelow(e.currentTarget))
        setShowNotifications(true)
    }

    const handleShowOnlineUsers = (e) => {
        setOnlineUsersAnchor(anchorBelow(e.currentTarget))
        setShowOnlineUsers(true)
    }

    const modals = (
        <>
            {showNotifications && (
                <NotificationsModal
                    isOpen={showNotifications}
                    messagesHook={messagesHook}
                    onClose={() => {
                        setShowNotifications(false)
                        window.dispatchEvent(new CustomEvent('messages-refresh'))
                    }}
                    onViewAll={() => {
                        setShowNotifications(false)
                        handleMenuClick('Notifications')
                    }}
                    onSelectConversation={(otherId) => {
                        setShowNotifications(false)
                        onSelectView('Notifications', { initialConversationId: otherId })
                    }}
                    anchorStyle={notificationsAnchor}
                />
            )}
            {showOnlineUsers && (
                <OnlineUsersModal
                    isOpen={showOnlineUsers}
                    onClose={() => setShowOnlineUsers(false)}
                    anchorStyle={onlineUsersAnchor}
                />
            )}
        </>
    )

    const barProps = {
        combinedCount,
        entries,
        onRegionChange: handleRegionChange,
        onSelect: handleMenuClick,
        permittedRegions,
        regionCode,
        selectedView,
        userInitials,
        userName
    }

    if (isMobile) {
        return (
            <>
                <NavigationMobile {...barProps} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen}>
                    {children}
                </NavigationMobile>
                {modals}
            </>
        )
    }

    return (
        <>
            <NavigationBar
                {...barProps}
                compact={isCompactPreference}
                footer={footer}
                narrow={isTablet}
                onlineUsersCount={onlineUsersCount}
                onShowNotifications={handleShowNotifications}
                onShowOnlineUsers={handleShowOnlineUsers}
            >
                {children}
            </NavigationBar>
            {modals}
        </>
    )
}
