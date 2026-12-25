import { detectDeviceType } from '../../utils/devices/DeviceUtility'
import { SESSION_INVALID_EVENT } from '../../utils/network/APIUtility'
import { getCentralDay } from '../../utils/plans/PlanUtility'
import {
    ACTIVITY_THROTTLE_MS,
    buildRoleColorMap,
    getActiveDevices,
    HEARTBEAT_MAX_RETRIES,
    HEARTBEAT_TIMEOUT_MS,
    ONLINE_LIST_RETRY_DELAY_MS,
    STALE_THRESHOLD
} from '../../utils/presence/UserPresenceUtility'
import { Database } from '../database/DatabaseService'
import { UserService } from '../users/UserService'
import { OnlineListRecoveryService } from './OnlineListRecoveryService'
import { addRegionNames, fetchUserMeta } from './OnlineUserDetailService'
import {
    ACTIVITY_WRITE_OPTIONS,
    checkActiveDevicesCol,
    mergeActiveDevice,
    postPresence,
    readPresenceRows,
    sendOfflineOnClose
} from './PresenceRequestService'
import { PresenceTimerService } from './PresenceTimerService'

/** Presence: reports this user online, active or offline, and loads the list of who is online. */
class UserPresenceService {
    constructor() {
        this.listeners = []
        this.subscriptions = []
        this.isSetup = false
        // True from `pagehide` to `pageshow`, when the page is closing or frozen and requests
        // can't finish.
        this.pageIsGoingAway = false
        this.currentUserId = null
        this.lastActivityUpdate = 0
        this.lastLoginDateWritten = null
        this.onPresenceChange = this.handlePresenceChange.bind(this)
        this.onBeforeUnload = this.handleBeforeUnload.bind(this)
        this.onPageHide = this.handlePageHide.bind(this)
        this.onPageShow = this.handlePageShow.bind(this)
        this.onOnline = this.handleOnlineStatusChange.bind(this, true)
        this.onOffline = this.handleOnlineStatusChange.bind(this, false)
        this.onUserActivity = this.handleUserActivity.bind(this)
        this.onSessionEnd = this.cleanup.bind(this)

        this.onlineUsers = []
        this.regionNames = {}
        this.roleColorMap = {}
        this.onlineUsersListeners = []
        this.isOnlineUsersInitialized = false
        this.isOnlineUsersLoading = true
        this._refreshing = false
        this._refreshQueued = false
        this._refreshRun = 0
        this._userMetaCache = {}

        this.isGoingAway = () => this.pageIsGoingAway
        this.timers = new PresenceTimerService({
            onHeartbeat: () => this.updateHeartbeat(),
            onRefresh: () => this.notifyListeners()
        })
        this.onlineListRecovery = new OnlineListRecoveryService({
            isGoingAway: this.isGoingAway,
            onRecover: () => this.refreshOnlineUsers(true)
        })
    }

    /* Reporting this user's presence */

    async setup() {
        if (this.isSetup) return true
        // Callers at the same time share one setup, since subscribing the channel twice throws.
        if (this._setupPromise) return this._setupPromise
        this._setupPromise = (async () => {
            try {
                const user = await UserService.getCurrentUser()
                if (!user?.id) return false
                this.currentUserId = user.id
                const subscription = Database.channel('presence_changes')
                    .on(
                        'postgres_changes',
                        {
                            event: '*',
                            schema: 'public',
                            table: 'users_presence'
                        },
                        this.onPresenceChange
                    )
                    .subscribe()
                this.subscriptions.push(subscription)
                await this.setUserOnline(this.currentUserId)
                this._startPollers()
                this.setupActivityTracking()
                window.addEventListener('beforeunload', this.onBeforeUnload)
                window.addEventListener('pagehide', this.onPageHide)
                window.addEventListener('pageshow', this.onPageShow)
                window.addEventListener('online', this.onOnline)
                window.addEventListener('offline', this.onOffline)
                // Stop on sign-out, or the timers keep running for a user who is gone.
                window.addEventListener('authSignOut', this.onSessionEnd)
                window.addEventListener(SESSION_INVALID_EVENT, this.onSessionEnd)
                this.isSetup = true
                return true
            } catch (err) {
                console.error('Failed to setup presence tracking:', err)
                return false
            } finally {
                this._setupPromise = null
            }
        })()
        return this._setupPromise
    }

    setupActivityTracking() {
        document.addEventListener('click', this.onUserActivity)
        document.addEventListener('keydown', this.onUserActivity)
        document.addEventListener('mousemove', this.onUserActivity, { passive: true })
    }

    handlePresenceChange() {
        this.notifyListeners()
    }

    /** Updates the activity time, at most once per throttle window. The click that leaves the page
     *  comes before `pagehide`, so the write uses `keepalive` to survive. */
    handleUserActivity() {
        if (this.pageIsGoingAway) return
        const now = Date.now()
        if (now - this.lastActivityUpdate < ACTIVITY_THROTTLE_MS) return
        this.lastActivityUpdate = now
        this.updateActivity()
    }

    async updateActivity() {
        if (!this.currentUserId) return false
        try {
            if (!(await postPresence('/update-activity', { userId: this.currentUserId }, ACTIVITY_WRITE_OPTIONS)))
                return false
            mergeActiveDevice(this.currentUserId, detectDeviceType(), ACTIVITY_WRITE_OPTIONS)
            // Use the Central date; UTC would record a Texas evening login as tomorrow.
            const today = getCentralDay()
            if (this.lastLoginDateWritten !== today) {
                try {
                    // Mark the day written only after it succeeds, so a failed write is tried
                    // again.
                    if (
                        await postPresence(
                            '/update-last-login',
                            { date: today, userId: this.currentUserId },
                            ACTIVITY_WRITE_OPTIONS
                        )
                    ) {
                        this.lastLoginDateWritten = today
                    }
                } catch (err) {
                    console.error('Failed to update last_login_at:', err)
                }
            }
            return true
        } catch (err) {
            console.error('Failed to update activity:', err)
            return false
        }
    }

    /** Starts all background timers. Always start and stop them together with this pair, so none
     *  is left running. */
    _startPollers() {
        this.timers.start()
    }

    _stopPollers() {
        this.timers.stop()
        this.onlineListRecovery.cancel()
    }

    async setUserOnline(userId) {
        if (!userId) return false
        try {
            if (!(await postPresence('/set-online', { userId }))) return false
            mergeActiveDevice(userId, detectDeviceType())
            return true
        } catch (err) {
            console.error('Failed to set user online:', err)
            return false
        }
    }

    /** Updates `last_seen` with `keepalive` (it never sets `is_online`, so it's safe after going
     *  offline). A ping that stalls is dropped at HEARTBEAT_TIMEOUT_MS; a ping whose connection
     *  drops is sent again once, which keeps `last_seen` current instead of waiting out the
     *  interval. Both stay inside the interval, so only one ping is ever pending. */
    async updateHeartbeat() {
        if (!this.currentUserId) return false
        try {
            return await postPresence(
                '/heartbeat',
                { userId: this.currentUserId },
                { keepalive: true, maxRetries: HEARTBEAT_MAX_RETRIES, timeout: HEARTBEAT_TIMEOUT_MS }
            )
        } catch (err) {
            console.error('Failed to update heartbeat:', err)
            return false
        }
    }

    handleBeforeUnload() {
        if (!this.currentUserId) return
        sendOfflineOnClose(this.currentUserId)
    }

    /** Stops background requests as the page closes or is frozen. The flag also blocks list reloads
     *  that live updates would still start. */
    handlePageHide() {
        this.pageIsGoingAway = true
        this._stopPollers()
    }

    /** Clears the closing flag on any `pageshow`, and restarts timers when the page comes back from
     *  the back/forward cache. */
    handlePageShow(event) {
        this.pageIsGoingAway = false
        if (!event?.persisted || !this.currentUserId) return
        this._startPollers()
    }

    /** Stops the timers while offline. Nothing is written; the server marks quiet users offline
     *  itself. */
    handleOnlineStatusChange(isOnline) {
        if (!this.currentUserId) return
        if (isOnline) {
            this.setUserOnline(this.currentUserId)
            this._startPollers()
            // The connection is back, so the list is read now rather than at the next minute tick:
            // a read lost to the drop would otherwise show who was online before it for a minute.
            this.onlineListRecovery.cancel()
            this.refreshOnlineUsers(true)
        } else {
            this._stopPollers()
        }
    }

    /** Presence-change listeners (write side) */
    addListener(callback) {
        if (typeof callback === 'function') this.listeners.push(callback)
    }

    notifyListeners() {
        this.listeners.forEach((listener) => {
            try {
                listener()
            } catch (err) {
                console.error('Presence listener threw:', err)
            }
        })
    }

    cleanup() {
        this._stopPollers()
        document.removeEventListener('click', this.onUserActivity)
        document.removeEventListener('keydown', this.onUserActivity)
        document.removeEventListener('mousemove', this.onUserActivity)
        window.removeEventListener('beforeunload', this.onBeforeUnload)
        window.removeEventListener('pagehide', this.onPageHide)
        window.removeEventListener('pageshow', this.onPageShow)
        window.removeEventListener('online', this.onOnline)
        window.removeEventListener('offline', this.onOffline)
        window.removeEventListener('authSignOut', this.onSessionEnd)
        window.removeEventListener(SESSION_INVALID_EVENT, this.onSessionEnd)
        for (const sub of this.subscriptions) {
            try {
                Database.removeChannel(sub)
            } catch (err) {
                console.error('Failed to remove presence channel:', err)
            }
        }
        this.subscriptions = []
        this.listeners = []
        this.onlineUsersListeners = []
        this.isSetup = false
        this.currentUserId = null
        // Cleared so a later sign-in runs the full read-side init again
        // instead of taking the early return and leaving the list empty.
        this.isOnlineUsersInitialized = false
        this.isOnlineUsersLoading = true
        this.onlineUsers = []
        this._refreshQueued = false
        this._userMetaCache = {}
    }

    /* The online users list */

    async initOnlineUsers() {
        if (this.isOnlineUsersInitialized) return
        this.isOnlineUsersInitialized = true
        try {
            const [currentUser, allRoles] = await Promise.all([
                UserService.getCurrentUser(),
                UserService.getAllRoles().catch(() => [])
            ])
            this.currentUserId = currentUser?.id || null
            this.roleColorMap = buildRoleColorMap(allRoles)
        } catch (err) {
            console.error('Failed to initialize online users metadata:', err)
        }
        await this.refreshOnlineUsers(true)
        this.addListener(() => this.refreshOnlineUsers())
    }

    /** Reloads who is online, skipped while offline or closing. A change during a read queues one
     *  more read, and only the newest read updates the list. */
    async refreshOnlineUsers(force = false) {
        if (this.pageIsGoingAway) return
        if (this._refreshing && !force) {
            this._refreshQueued = true
            return
        }
        if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            this.isOnlineUsersLoading = false
            this._notifyOnlineUsersListeners()
            return
        }
        this._refreshing = true
        const run = ++this._refreshRun
        try {
            const fiveMinutesAgo = new Date(Date.now() - STALE_THRESHOLD).toISOString()
            const hasDevicesCol = await checkActiveDevicesCol()
            const cols = hasDevicesCol
                ? 'user_id, last_seen, last_activity, is_online, active_devices'
                : 'user_id, last_seen, last_activity, is_online'
            let { data: presences, error } = await readPresenceRows(cols, fiveMinutesAgo)
            // A read lost to a brief drop would otherwise leave the list as it was until the next
            // presence change, so it is asked again once before the list gives up on it.
            if (error && !this.pageIsGoingAway) {
                await new Promise((resolve) => setTimeout(resolve, ONLINE_LIST_RETRY_DELAY_MS))
                if (this.pageIsGoingAway || run !== this._refreshRun) return
                ;({ data: presences, error } = await readPresenceRows(cols, fiveMinutesAgo))
            }
            if (error) {
                this.isOnlineUsersLoading = false
                this._notifyOnlineUsersListeners()
                this.onlineListRecovery.schedule()
                return
            }
            this.onlineListRecovery.cancel()
            let presenceList = presences || []
            if (this.currentUserId && !presenceList.some((p) => p.user_id === this.currentUserId)) {
                presenceList = [
                    ...presenceList,
                    {
                        active_devices: { [detectDeviceType()]: new Date().toISOString() },
                        is_online: true,
                        last_activity: new Date().toISOString(),
                        last_seen: new Date().toISOString(),
                        user_id: this.currentUserId
                    }
                ]
            }
            const uncached = presenceList.filter((p) => !this._userMetaCache[p.user_id])
            if (uncached.length > 0) {
                await Promise.all(uncached.map((p) => this._fetchAndCacheMeta(p.user_id)))
            }
            if (run !== this._refreshRun) return
            this.onlineUsers = presenceList
                .map((p) => {
                    const meta = this._userMetaCache[p.user_id] || {}
                    const isSelf = p.user_id === this.currentUserId
                    return {
                        activeDevices: getActiveDevices(p.active_devices, isSelf),
                        id: p.user_id,
                        isCurrentUser: isSelf,
                        lastActivity: p.last_activity,
                        lastSeen: p.last_seen,
                        name: meta.name || 'Unknown User',
                        regionCode: meta.regionCode || null,
                        roleWeight: meta.roleWeight || 0,
                        roles: meta.roles || []
                    }
                })
                .sort((a, b) => (b.roleWeight || 0) - (a.roleWeight || 0))
            this.isOnlineUsersLoading = false
            if (await addRegionNames(this.regionNames, this.onlineUsers, this.isGoingAway))
                this._notifyOnlineUsersListeners()
            this._notifyOnlineUsersListeners()
        } catch (err) {
            console.error('Failed to refresh online users:', err)
            this.isOnlineUsersLoading = false
            this._notifyOnlineUsersListeners()
        } finally {
            if (run === this._refreshRun) {
                this._refreshing = false
                if (this._refreshQueued) {
                    this._refreshQueued = false
                    this.refreshOnlineUsers()
                }
            }
        }
    }

    /** Caches a user's name, roles, weight and region. Checks the closing flag again, since the
     *  page may start closing while this waits. */
    async _fetchAndCacheMeta(userId) {
        if (this.pageIsGoingAway) return
        const meta = await fetchUserMeta(userId, this.isGoingAway)
        // Read after the wait, since `cleanup` replaces the cache.
        this._userMetaCache[userId] = meta
    }

    getOnlineUsers() {
        return this.onlineUsers
    }

    getRegionNames() {
        return this.regionNames
    }

    getRoleColorMap() {
        return this.roleColorMap
    }

    getIsLoading() {
        return this.isOnlineUsersLoading
    }

    /** Online-users-list listeners (read side) */
    addOnlineUsersListener(callback) {
        if (typeof callback === 'function') this.onlineUsersListeners.push(callback)
    }

    removeOnlineUsersListener(callback) {
        this.onlineUsersListeners = this.onlineUsersListeners.filter((listener) => listener !== callback)
    }

    _notifyOnlineUsersListeners() {
        const snapshot = {
            isLoading: this.isOnlineUsersLoading,
            regionNames: this.regionNames,
            roleColorMap: this.roleColorMap,
            users: this.onlineUsers
        }
        this.onlineUsersListeners.forEach((callback) => {
            try {
                callback(snapshot)
            } catch (err) {
                console.error('Online users listener threw:', err)
            }
        })
    }
}

const instance = new UserPresenceService()
export { instance as UserPresenceService }
export default instance
