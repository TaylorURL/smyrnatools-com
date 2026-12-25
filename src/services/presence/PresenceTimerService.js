import { CLEANUP_INTERVAL_MS, HEARTBEAT_INTERVAL_MS } from '../../utils/presence/UserPresenceUtility'
import { postPresence } from './PresenceRequestService'

/** Runs the background timers behind presence: the heartbeat, the cleanup of stale records and the
 *  refresh of the people shown. They start and stop together, so none is left running. */
export class PresenceTimerService {
    /** `onHeartbeat` sends the ping; `onRefresh` runs after a cleanup and on every refresh tick. */
    constructor({ onHeartbeat, onRefresh }) {
        this.onHeartbeat = onHeartbeat
        this.onRefresh = onRefresh
        this.heartbeatInterval = null
        this.cleanupInterval = null
        this.activityRefreshInterval = null
    }

    start() {
        this.stop()
        this.heartbeatInterval = setInterval(() => this.onHeartbeat(), HEARTBEAT_INTERVAL_MS)
        this.cleanupInterval = setInterval(() => this._cleanUpStaleRecords(), CLEANUP_INTERVAL_MS)
        this.activityRefreshInterval = setInterval(() => this.onRefresh(), CLEANUP_INTERVAL_MS)
    }

    stop() {
        this._clearInterval('heartbeatInterval')
        this._clearInterval('cleanupInterval')
        this._clearInterval('activityRefreshInterval')
    }

    async _cleanUpStaleRecords() {
        try {
            if (!(await postPresence('/cleanup', {}))) return
            this.onRefresh()
        } catch (err) {
            console.error('Failed to clean up stale presence records:', err)
        }
    }

    _clearInterval(name) {
        if (this[name]) {
            clearInterval(this[name])
            this[name] = null
        }
    }
}
