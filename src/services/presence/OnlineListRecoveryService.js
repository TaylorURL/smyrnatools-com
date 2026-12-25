import { ONLINE_LIST_RECOVERY_ATTEMPTS, ONLINE_LIST_RECOVERY_DELAY_MS } from '../../utils/presence/UserPresenceUtility'

/** Times the extra reads of the online list that follow a failed one. */
export class OnlineListRecoveryService {
    /** `isGoingAway` says whether the page is closing; `onRecover` reads the list again. */
    constructor({ isGoingAway, onRecover }) {
        this.isGoingAway = isGoingAway
        this.onRecover = onRecover
        this._timer = null
        this._attempts = 0
    }

    /** Reads the online list again shortly after a read that already failed twice, so a drop of a
     *  few seconds doesn't leave the list as it was until the minute timer comes round. A run of
     *  failures gets ONLINE_LIST_RECOVERY_ATTEMPTS of these and then waits for that timer, so a
     *  connection that stays down is not read over and over. */
    schedule() {
        if (this._timer || this.isGoingAway()) return
        if (this._attempts >= ONLINE_LIST_RECOVERY_ATTEMPTS) return
        this._attempts += 1
        this._timer = setTimeout(() => {
            this._timer = null
            if (this.isGoingAway()) return
            this.onRecover()
        }, ONLINE_LIST_RECOVERY_DELAY_MS)
    }

    /** Drops a pending recovery read and lets the next run of failures have the full set again. */
    cancel() {
        if (this._timer) {
            clearTimeout(this._timer)
            this._timer = null
        }
        this._attempts = 0
    }
}
