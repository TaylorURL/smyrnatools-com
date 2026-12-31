import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react'

import EmptyState from './components/layout/EmptyState'
import AppFooter from './components/shell/AppFooter'
import LockedOverlay from './components/shell/LockedOverlay'
import OfflineOverlay from './components/shell/OfflineOverlay'
import TerminatedOverlay from './components/shell/TerminatedOverlay'
import VersionUpdateBanner from './components/shell/VersionUpdateBanner'
import WebOverlay from './components/shell/WebOverlay'
import TutorialManager from './components/tutorials/TutorialManager'
import { VALID_START_PAGE_IDS } from './constants/accounts/MyAccountConstants'
import { EXTENSION_DOWNLOAD_PATH, EXTENSION_DOWNLOAD_VIEW } from './constants/extensions/ExtensionConstants'
import { MATERIAL_LOGISTICS_PAGES } from './constants/navigation/NavigationConstants'
import { useAuthSession } from './hooks/auth/useAuthSession'
import useDispatchRelay from './hooks/dispatch/useDispatchRelay'
import { useOfflineDetection } from './hooks/network/useOfflineDetection'
import { usePreferences } from './hooks/preferences/usePreferences'
import { useThemeMode } from './hooks/themes/useThemeMode'
import { useTutorial } from './hooks/tutorials/useTutorial'
import { useVersionCheck } from './hooks/versions/useVersionCheck'
import { getSessionUserId } from './services/auth/SessionService'
import { NetworkService } from './services/network/NetworkService'
import { importChunk, lazyWithRecovery } from './utils/network/ChunkRecoveryUtility'
import FrontDoorView from './views/auth/FrontDoorView'
import LoginView from './views/auth/LoginView'

// The navigation and messages provider show only when signed in, and they pull in the database
// code. Loading them on sign-in keeps that code off the login page.
const importMessagesContext = () => import('./context/messages/MessagesContext')
const importNavigation = () => import('./components/navigation/Navigation')
const MessagesProvider = lazyWithRecovery(() =>
    importMessagesContext().then((module) => ({ default: module.MessagesProvider }))
)
const Navigation = lazyWithRecovery(importNavigation)
const AppInstallPromptModal = lazyWithRecovery(() => import('./components/shell/AppInstallPromptModal'))
const DashboardView = lazyWithRecovery(() => import('./views/dashboards/DashboardView'))
const DispatchView = lazyWithRecovery(() => import('./views/dispatch/DispatchView'))
const EquipmentsView = lazyWithRecovery(() => import('./views/equipment/EquipmentsView'))
const ExtensionDownloadView = lazyWithRecovery(() => import('./views/extensions/ExtensionDownloadView'))
const ManagersView = lazyWithRecovery(() => import('./views/managers/ManagersView'))
const MaterialLogisticsView = lazyWithRecovery(() => import('./views/material-logistics/MaterialLogisticsView'))
const MixerDetailView = lazyWithRecovery(() => import('./views/mixers/MixerDetailView'))
const MixersView = lazyWithRecovery(() => import('./views/mixers/MixersView'))
const MyAccountView = lazyWithRecovery(() => import('./views/accounts/MyAccountView'))
const OperatorsView = lazyWithRecovery(() => import('./views/operators/OperatorsView'))
const PickupTrucksView = lazyWithRecovery(() => import('./views/pickup-trucks/PickupTrucksView'))
const PlantsView = lazyWithRecovery(() => import('./views/plants/PlantsView'))
const RegionsView = lazyWithRecovery(() => import('./views/regions/RegionsView'))
const RolesView = lazyWithRecovery(() => import('./views/roles/RolesView'))
const TractorsView = lazyWithRecovery(() => import('./views/tractors/TractorsView'))
const TrailersView = lazyWithRecovery(() => import('./views/trailers/TrailersView'))
const NotificationsView = lazyWithRecovery(() => import('./views/messages/NotificationsView'))
// These are used only when signed in, and the database code is large, so they load on demand.
const loadDatabase = () =>
    importChunk(() => import('./services/database/DatabaseService')).then((module) => module.Database)
const loadUserService = () =>
    importChunk(() => import('./services/users/UserService')).then((module) => module.UserService)
// Views each region type allows. On a region change, a view that doesn't fit goes back to the
// Dashboard. MyAccount, Notifications and the extension's page are never checked.

/** Only these views survive a switch into an "Office" region. */
const OFFICE_VISIBLE_VIEWS = new Set([
    'Dashboard',
    'Managers',
    'Plants',
    'Regions',
    'Roles',
    ...Object.keys(MATERIAL_LOGISTICS_PAGES)
])
/** Every view except these survives a switch into an "Aggregate" region. */
const AGGREGATE_HIDDEN_VIEWS = new Set(['Dispatch', 'Mixers', 'Plants', 'Regions'])
/** Every view except these survives a switch into any other region type. */
const DEFAULT_HIDDEN_VIEWS = new Set(['Plants', 'Regions'])
/** Whether the browser is on the extension's own address, with or without a slash at the end. */
const isExtensionAddress = () => window.location.pathname.replace(/\/+$/, '') === EXTENSION_DOWNLOAD_PATH
/** Drops the extension's address once another page opens, so a reload stays on that page's app. */
const leaveExtensionAddress = (view) => {
    if (view !== EXTENSION_DOWNLOAD_VIEW && isExtensionAddress()) window.history.replaceState(null, '', '/')
}
function AppContent() {
    // A fresh page has no session in memory, so the first render is the sign-in screen, which
    // matches the pre-drawn page.
    const [userId, setUserId] = useState(getSessionUserId)
    const [selectedView, setSelectedView] = useState({ initialStatusFilter: null, view: 'Dashboard' })
    const [title, setTitle] = useState('Dashboard')
    const [selectedMixer, setSelectedMixer] = useState(null)
    const [webViewURL, setWebViewURL] = useState(null)
    const [userDisplayName, setUserDisplayName] = useState('')
    const [isGuestOnly, setIsGuestOnly] = useState(false)
    const [rolesLoaded, setRolesLoaded] = useState(false)
    const [offlineMode, setOfflineMode] = useState(false)
    const [terminatedMode, setTerminatedMode] = useState(false)
    const [regionKey, setRegionKey] = useState(0)
    const [sessionChecked, setSessionChecked] = useState(true)
    const { onlineStreakRef, offlineStreakRef, offlineSinceRef } = useOfflineDetection(setOfflineMode)
    const { preferences, loading: preferencesLoading } = usePreferences()
    const startPageAppliedRef = useRef(false)
    useDispatchRelay(rolesLoaded && !isGuestOnly ? userId : null)
    useAuthSession(setUserId, setIsGuestOnly, setRolesLoaded, setSelectedView, setSessionChecked)
    useThemeMode()
    const { triggerTutorial } = useTutorial()
    // Opens the user's start page once, after preferences and roles load. A page not in
    // VALID_START_PAGE_IDS is ignored; later preference changes don't move the user.
    useEffect(() => {
        if (startPageAppliedRef.current || preferencesLoading || !userId || !rolesLoaded || isGuestOnly) return
        startPageAppliedRef.current = true
        if (isExtensionAddress()) return
        const page = preferences.startPage
        if (page && page !== 'Dashboard' && VALID_START_PAGE_IDS.has(page)) {
            setSelectedView({ initialStatusFilter: null, view: page })
        }
        if (new URLSearchParams(window.location.search).get('view') === 'dispatch') {
            setSelectedView({ initialStatusFilter: null, view: 'Dispatch' })
        }
    }, [preferencesLoading, userId, rolesLoaded, isGuestOnly, preferences.startPage])
    // Runs on every sign-in, not once, so signing back in at this address opens it again.
    useEffect(() => {
        if (!userId || !rolesLoaded || isGuestOnly || !isExtensionAddress()) return
        setSelectedView({ initialStatusFilter: null, view: EXTENSION_DOWNLOAD_VIEW })
    }, [userId, rolesLoaded, isGuestOnly])
    useEffect(() => {
        if (userId && rolesLoaded) {
            triggerTutorial('account-nav-hint', 2000)
        }
    }, [userId, rolesLoaded, triggerTutorial])
    // The navigation and messages code loads as soon as there is a session, while roles still load.
    useEffect(() => {
        if (!userId) return
        importChunk(importNavigation).catch(() => {})
        importChunk(importMessagesContext).catch(() => {})
    }, [userId])
    useEffect(() => {
        if (!userId) return
        loadUserService()
            .then((service) => service.getCurrentUser())
            .catch(() => {})
    }, [userId])
    useEffect(() => {
        const handleRegionChange = (event) => {
            const regionType = event?.detail?.type
            const view = selectedView?.view
            const isViewAllowed = (v, t) => {
                if (!v || v === 'MyAccount' || v === 'Notifications' || v === EXTENSION_DOWNLOAD_VIEW) return true
                if (t === 'Office') return OFFICE_VISIBLE_VIEWS.has(v)
                if (t === 'Aggregate') return !AGGREGATE_HIDDEN_VIEWS.has(v)
                return !DEFAULT_HIDDEN_VIEWS.has(v)
            }
            if (!isViewAllowed(view, regionType)) {
                setSelectedView({ initialStatusFilter: null, view: 'Dashboard' })
            }
            setRegionKey((prev) => prev + 1)
        }
        window.addEventListener('region-changed', handleRegionChange)
        return () => window.removeEventListener('region-changed', handleRegionChange)
    }, [selectedView])
    useEffect(() => {
        if (!userId || rolesLoaded) return
        let cancelled = false
        const loadRoles = async () => {
            try {
                const userService = await loadUserService()
                const roles = await userService.getUserRoles(userId)
                if (cancelled) return
                if (roles?.some((r) => r?.name?.toLowerCase() === 'terminated')) {
                    setTerminatedMode(true)
                    setRolesLoaded(true)
                    return
                }
                const guestOnly = roles.length > 0 && roles.every((r) => r?.name?.toLowerCase() === 'guest')
                setIsGuestOnly(guestOnly)
                setRolesLoaded(true)
                if (guestOnly) setSelectedView({ initialStatusFilter: null, view: 'Guest' })
            } catch (err) {
                if (!cancelled) {
                    setIsGuestOnly(false)
                    setRolesLoaded(true)
                }
            }
        }
        loadRoles()
        return () => {
            cancelled = true
        }
    }, [userId, rolesLoaded])
    useEffect(() => {
        if (!userId) return
        loadDatabase()
            .then((database) =>
                database.from('users_profiles').select('first_name, last_name').eq('id', userId).single()
            )
            .then(({ data, error }) => {
                if (!error && data) {
                    const name = `${data.first_name || ''} ${data.last_name || ''}`.trim()
                    if (name) {
                        setTitle(`Welcome, ${name}`)
                        setUserDisplayName(name)
                    } else {
                        setUserDisplayName(userId.substring(0, 8))
                    }
                }
            })
            .catch(() => {})
    }, [userId])
    useEffect(() => {
        document.querySelectorAll('[data-content-scroll]').forEach((el) => el.scrollTo(0, 0))
    }, [selectedView.view])
    const handleViewSelection = useCallback(
        (viewId, options = {}) => {
            if (isGuestOnly && viewId !== 'Guest') return
            leaveExtensionAddress(viewId)
            setSelectedView({
                initialConversationId: options.initialConversationId || null,
                initialStatusFilter: null,
                view: viewId
            })
            setTitle(viewId === 'Guest' ? 'Access Pending' : viewId)
            setSelectedMixer((prev) => (prev && viewId !== 'Mixers' ? null : prev))
        },
        [isGuestOnly]
    )
    const handleSetSelectedView = useCallback(
        (view, initialStatusFilter = null, initialSelectedPlant = null, initialPositionFilter = null) => {
            leaveExtensionAddress(view)
            setSelectedView({ initialPositionFilter, initialSelectedPlant, initialStatusFilter, view })
        },
        []
    )
    const handleRetryConnection = useCallback(async () => {
        if (!navigator.onLine) return
        const ok = await NetworkService.checkConnection()
        if (ok) {
            onlineStreakRef.current = 0
            offlineStreakRef.current = 0
            offlineSinceRef.current = null
            setOfflineMode(false)
        }
    }, [onlineStreakRef, offlineStreakRef, offlineSinceRef])
    const handleReloadIfOnline = useCallback(async () => {
        if (!navigator.onLine) return
        const ok = await NetworkService.checkConnection()
        if (ok) {
            onlineStreakRef.current = 0
            offlineStreakRef.current = 0
            offlineSinceRef.current = null
            setOfflineMode(false)
            window.location.reload()
        }
    }, [onlineStreakRef, offlineStreakRef, offlineSinceRef])
    const handleCloseWebView = useCallback(() => setWebViewURL(null), [])
    const renderCurrentView = () => {
        if (!userId) return <LoginView />
        if (!rolesLoaded) return null
        if (isGuestOnly) return null
        if (webViewURL) return <WebOverlay url={webViewURL} onClose={handleCloseWebView} />
        // Every Material Logistics page is one running app, so switching pages never reloads it.
        if (MATERIAL_LOGISTICS_PAGES[selectedView.view]) {
            return (
                <MaterialLogisticsView
                    page={MATERIAL_LOGISTICS_PAGES[selectedView.view]}
                    onPageChange={handleViewSelection}
                />
            )
        }
        switch (selectedView.view) {
            case 'Dashboard':
                return <DashboardView />
            case 'Dispatch':
                return <DispatchView />
            case 'Mixers':
                if (selectedMixer) {
                    return (
                        <MixerDetailView
                            mixerId={selectedMixer}
                            onClose={() => {
                                setSelectedMixer(null)
                                setTitle('Mixers')
                            }}
                        />
                    )
                }
                return (
                    <MixersView
                        onSelectMixer={(id) => {
                            if (id) {
                                setSelectedMixer(id)
                                setTitle('Mixer Details')
                            }
                        }}
                        setSelectedView={handleSetSelectedView}
                    />
                )
            case 'Operators':
                return (
                    <OperatorsView
                        title={title}
                        initialStatusFilter={selectedView.initialStatusFilter}
                        initialSelectedPlant={selectedView.initialSelectedPlant}
                        initialPositionFilter={selectedView.initialPositionFilter}
                    />
                )
            case 'Managers':
                return <ManagersView title={title} />
            case 'Tractors':
                return <TractorsView title="Tractor Fleet" setSelectedView={handleSetSelectedView} />
            case 'Trailers':
                return <TrailersView title="Trailer Fleet" onSelectTrailer={() => {}} />
            case 'Heavy Equipment':
                return <EquipmentsView title="Equipment Fleet" onSelectEquipment={() => {}} />
            case 'Pickup Trucks':
                return <PickupTrucksView title="Pickup Trucks" />
            case 'Plants':
                return <PlantsView title="Plants" />
            case 'Regions':
                return <RegionsView title="Regions" />
            case 'Roles':
                return <RolesView />
            case EXTENSION_DOWNLOAD_VIEW:
                return <ExtensionDownloadView />
            case 'MyAccount': {
                const effectiveUserId = userId || getSessionUserId()
                return effectiveUserId ? (
                    <MyAccountView userId={effectiveUserId} onSelectView={handleViewSelection} />
                ) : (
                    <LoginView />
                )
            }
            case 'Notifications':
                return (
                    <NotificationsView
                        userId={userId}
                        initialConversationId={selectedView.initialConversationId || null}
                    />
                )
            default:
                return (
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <EmptyState title="View Not Found">
                            No view is registered under the name &quot;{selectedView.view}&quot;. Choose one from the
                            navigation above.
                        </EmptyState>
                    </div>
                )
        }
    }
    if (terminatedMode) return <TerminatedOverlay />
    if (!sessionChecked) return null
    if (!userId) return <FrontDoorView />
    if (!rolesLoaded) return null
    return (
        <div className="relative z-base flex h-screen supports-[height:1dvh]:h-[100dvh] w-full flex-col overflow-hidden bg-transparent font-sans">
            <Suspense fallback={null}>
                <MessagesProvider userId={userId}>
                    <Navigation
                        footer={<AppFooter />}
                        selectedView={selectedView.view}
                        onSelectView={handleViewSelection}
                        onExternalLink={setWebViewURL}
                        userName={userDisplayName}
                        userDisplayName={userDisplayName}
                        userId={userId}
                    >
                        <Suspense fallback={null}>
                            <div key={`view-${regionKey}`} className="flex min-h-full flex-col">
                                <div className="relative flex-1">{renderCurrentView()}</div>
                            </div>
                        </Suspense>
                    </Navigation>
                </MessagesProvider>
            </Suspense>
            {offlineMode && <OfflineOverlay onRetry={handleRetryConnection} onReload={handleReloadIfOnline} />}
            {isGuestOnly && <LockedOverlay reason="guest-only" />}
        </div>
    )
}
function App() {
    const { hasUpdate, dismiss } = useVersionCheck()
    useEffect(() => {
        document.documentElement.style.overflowX = 'hidden'
        document.body.style.overflowX = 'hidden'
        return () => {
            document.documentElement.style.overflowX = ''
            document.body.style.overflowX = ''
        }
    }, [])
    return (
        <>
            <AppContent />
            <Suspense fallback={null}>
                <AppInstallPromptModal />
            </Suspense>
            <TutorialManager />
            {hasUpdate && <VersionUpdateBanner onDismiss={dismiss} />}
            <Analytics />
            <SpeedInsights />
        </>
    )
}
export default App
