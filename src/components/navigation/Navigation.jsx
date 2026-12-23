import React, { useMemo, useState } from 'react'

import {
    ADMIN_ITEMS,
    ASSET_ITEMS,
    MATERIAL_LOGISTICS_ITEMS,
    PEOPLE_ITEMS,
    TOOLS_ITEMS
} from '../../constants/navigation/NavigationConstants'
import { useIsMobile } from '../../hooks/devices/useIsMobile'
import { useSharedMessages } from '../../hooks/messages/useSharedMessages'
import { useOnlineUsersCount } from '../../hooks/navigation/useOnlineUsersCount'
import { usePermittedRegions } from '../../hooks/navigation/usePermittedRegions'
import { useVisibleMenuItems } from '../../hooks/navigation/useVisibleMenuItems'
import { usePreferences } from '../../hooks/preferences/usePreferences'
import { leaveRecord } from '../../utils/records/RecordSaveUtility'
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

/** App navigation: a top bar and a strip of page icons on desktop and tablet, which also opens under
 *  the pointer unless the user chose `two_level_tabs`; on phones a top bar and a bottom bar. */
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
        leaveRecord(() => {
            updatePreferences('selectedRegion', newRegion)
            window.dispatchEvent(new CustomEvent('region-changed', { detail: newRegion }))
        })
    }

    // The bar's popovers open under their button. They are 24rem wide and stay 8px inside the
    // window, also when it is made smaller while one is open.
    const anchorBelow = (el) => {
        const rect = el.getBoundingClientRect()
        const top = rect.bottom + 8
        return {
            left: `max(8px, min(${rect.right}px - 24rem, 100vw - 24rem - 8px))`,
            maxHeight: `min(76vh, 100vh - ${top + 8}px)`,
            top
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

    const navProps = {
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
                <NavigationMobile {...navProps} mobileMenuOpen={mobileMenuOpen} setMobileMenuOpen={setMobileMenuOpen}>
                    {children}
                </NavigationMobile>
                {modals}
            </>
        )
    }

    return (
        <>
            <NavigationSidebar
                {...navProps}
                openOnHover={!isCompactPreference}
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
