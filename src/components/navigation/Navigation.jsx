import React, { useMemo, useState } from 'react'

import {
    ADMIN_ITEMS,
    ASSET_ITEMS,
    MATERIAL_LOGISTICS_ITEMS,
    PEOPLE_ITEMS,
    TOOLS_ITEMS
} from '../../constants/navigation/NavigationConstants'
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
import NavigationMobile from './NavigationMobile'
import NavigationSidebar from './NavigationSidebar'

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

/** App navigation: a left rail on desktop and tablet (icons only on tablets or with "Compact",
 *  stored as `two_level_tabs`), and on phones a top bar whose menu opens the rail as a drawer. */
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
    const accentColor = useAccentColor()

    const regionType = preferences.selectedRegion?.type
    const regionCode = preferences.selectedRegion?.code

    const messagesHook = useSharedMessages()
    const combinedCount = messagesHook.unreadCount || 0
    const onlineUsersCount = useOnlineUsersCount()
    const permittedRegions = usePermittedRegions(userId, regionCode, updatePreferences)
    const visibleMenuItems = useVisibleMenuItems(userId, regionType, regionCode)

    const groupFlags = useMemo(
        () => ({
            hasAdmin: visibleMenuItems.some((i) => ADMIN_ITEMS.includes(i.id)),
            hasAssets: visibleMenuItems.some((i) => ASSET_ITEMS.includes(i.id)),
            hasLogistics: visibleMenuItems.some((i) => MATERIAL_LOGISTICS_ITEMS.includes(i.id)),
            hasPeople: visibleMenuItems.some((i) => PEOPLE_ITEMS.includes(i.id)),
            hasTools: visibleMenuItems.some((i) => TOOLS_ITEMS.includes(i.id))
        }),
        [visibleMenuItems]
    )

    const standaloneItems = useMemo(
        () =>
            visibleMenuItems.filter(
                (i) =>
                    !ASSET_ITEMS.includes(i.id) &&
                    !(groupFlags.hasPeople && PEOPLE_ITEMS.includes(i.id)) &&
                    !(groupFlags.hasTools && TOOLS_ITEMS.includes(i.id)) &&
                    !MATERIAL_LOGISTICS_ITEMS.includes(i.id) &&
                    !(groupFlags.hasAdmin && ADMIN_ITEMS.includes(i.id))
            ),
        [visibleMenuItems, groupFlags]
    )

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

    // The rail's popovers open to its right, level with the button's bottom
    // edge, so they never cover the rail itself. They are 24rem wide and stay
    // 8px inside the window, also when it is made smaller while one is open.
    const anchorBeside = (el) => {
        const rect = el.getBoundingClientRect()
        const bottom = Math.max(8, window.innerHeight - rect.bottom)
        return {
            bottom,
            left: `max(8px, min(${rect.right + 8}px, 100vw - 24rem - 8px))`,
            maxHeight: `min(76vh, 100vh - ${bottom + 8}px)`
        }
    }

    const handleShowNotifications = (e) => {
        setNotificationsAnchor(anchorBeside(e.currentTarget))
        setShowNotifications(true)
    }

    const handleShowOnlineUsers = (e) => {
        setOnlineUsersAnchor(anchorBeside(e.currentTarget))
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

    const railProps = {
        accentColor,
        combinedCount,
        groupFlags,
        onMenuClick: handleMenuClick,
        onRegionChange: handleRegionChange,
        onlineUsersCount,
        permittedRegions,
        regionCode,
        selectedView,
        standaloneItems,
        userInitials,
        userName,
        visibleMenuItems
    }

    if (isMobile) {
        return (
            <>
                <NavigationMobile {...railProps} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen}>
                    {children}
                </NavigationMobile>
                {modals}
            </>
        )
    }

    return (
        <>
            <NavigationSidebar
                {...railProps}
                compact={isTablet || isCompactPreference}
                // Tablets always get the icon rail, so the toggle shows only elsewhere. It writes
                // the same setting as Preferences > Navigation.
                onToggleCompact={
                    isTablet
                        ? undefined
                        : () => updatePreferences('navStyle', isCompactPreference ? 'top_bar_basic' : 'two_level_tabs')
                }
                footer={footer}
                onShowNotifications={handleShowNotifications}
                onShowOnlineUsers={handleShowOnlineUsers}
            >
                {children}
            </NavigationSidebar>
            {modals}
        </>
    )
}
