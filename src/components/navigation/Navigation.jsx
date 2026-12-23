import React, { useCallback, useMemo, useState } from 'react'

import { MENU_ITEMS } from '../../constants/navigation/NavigationConstants'
import { TopBarContext } from '../../context/navigation/TopBarContext'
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

/** Pages that are not in the menu, for the bar's title before they load. */
const OTHER_TITLES = { MyAccount: 'Account', Notifications: 'Messages' }

/** App navigation: a rail and a top bar on desktop and tablet (the rail shows icons only on tablets
 *  or with "Compact", stored as `two_level_tabs`), and bars at the top and bottom on phones. */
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
    const [titleSlot, setTitleSlot] = useState(null)
    const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), [])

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

    /** Popovers open under the bar's button, with their right edges level. */
    const anchorUnder = (el) => {
        const rect = el.getBoundingClientRect()
        return {
            maxHeight: `min(76vh, 100vh - ${rect.bottom + 16}px)`,
            right: Math.max(8, window.innerWidth - rect.right),
            top: rect.bottom + 8
        }
    }

    const handleShowNotifications = (e) => {
        setNotificationsAnchor(anchorUnder(e.currentTarget))
        setShowNotifications(true)
    }

    const handleShowOnlineUsers = (e) => {
        setOnlineUsersAnchor(anchorUnder(e.currentTarget))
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

    const shellProps = {
        combinedCount,
        fallbackTitle: MENU_ITEMS.find((item) => item.id === selectedView)?.text ?? OTHER_TITLES[selectedView],
        onMenuClick: handleMenuClick,
        onRegionChange: handleRegionChange,
        permittedRegions,
        regionCode,
        selectedView,
        titleRef: setTitleSlot,
        userInitials,
        userName,
        visibleMenuItems
    }

    return (
        <TopBarContext.Provider value={titleSlot}>
            {isMobile ? (
                <NavigationMobile
                    {...shellProps}
                    mobileMenuOpen={mobileMenuOpen}
                    onCloseMenu={closeMobileMenu}
                    onOpenMenu={() => setMobileMenuOpen(true)}
                >
                    {children}
                </NavigationMobile>
            ) : (
                <NavigationSidebar
                    {...shellProps}
                    compact={isTablet || isCompactPreference}
                    // Tablets always get the icon rail, so the toggle shows only elsewhere. It writes
                    // the same setting as Preferences > Navigation.
                    onToggleCompact={
                        isTablet
                            ? undefined
                            : () =>
                                  updatePreferences(
                                      'navStyle',
                                      isCompactPreference ? 'top_bar_basic' : 'two_level_tabs'
                                  )
                    }
                    footer={footer}
                    onlineUsersCount={onlineUsersCount}
                    onShowNotifications={handleShowNotifications}
                    onShowOnlineUsers={handleShowOnlineUsers}
                >
                    {children}
                </NavigationSidebar>
            )}
            {modals}
        </TopBarContext.Provider>
    )
}
