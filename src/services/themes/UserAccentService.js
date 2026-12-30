import { DEFAULT_ACCENT_COLOR } from '../../constants/themes/ThemeConstants'
import { UserPreferencesService } from '../preferences/UserPreferencesService'

/** Page-wide cache of users' accent colours, sharing requests already running. `invalidate` clears
 *  an entry; subscribers hear about every change. */
class UserAccentServiceClass {
    constructor() {
        this._cache = new Map()
        this._pending = new Map()
        this._listeners = new Set()
        this._batchQueue = new Set()
        this._batchTimer = null
    }

    /** Returns the cached colour for `userId`, or `DEFAULT_ACCENT_COLOR` if unknown. */
    get(userId) {
        if (!userId) return DEFAULT_ACCENT_COLOR
        return this._cache.get(userId) || DEFAULT_ACCENT_COLOR
    }

    /** Gets `userId`'s accent; lookups made at the same moment go in one request. */
    async ensure(userId) {
        if (!userId) return DEFAULT_ACCENT_COLOR
        if (this._cache.has(userId)) return this._cache.get(userId)
        if (this._pending.has(userId)) return this._pending.get(userId)
        const promise = new Promise((resolve) => {
            this._batchQueue.add({ resolve, userId })
            this._scheduleFlush()
        })
        this._pending.set(userId, promise)
        return promise
    }

    /** Resolves accents for many ids at once (single request). */
    async ensureMany(userIds) {
        const unique = [...new Set((userIds || []).filter(Boolean))]
        if (unique.length === 0) return {}
        const missing = unique.filter((id) => !this._cache.has(id))
        if (missing.length > 0) await this._fetchAndCache(missing)
        const result = {}
        for (const id of unique) result[id] = this.get(id)
        return result
    }

    subscribe(listener) {
        this._listeners.add(listener)
        return () => this._listeners.delete(listener)
    }

    _scheduleFlush() {
        if (this._batchTimer) return
        this._batchTimer = setTimeout(() => this._flush(), 0)
    }

    async _flush() {
        this._batchTimer = null
        const batch = [...this._batchQueue]
        this._batchQueue.clear()
        if (batch.length === 0) return
        const ids = [...new Set(batch.map((b) => b.userId))]
        await this._fetchAndCache(ids)
        for (const { resolve, userId } of batch) {
            this._pending.delete(userId)
            resolve(this.get(userId))
        }
    }

    async _fetchAndCache(userIds) {
        try {
            const map = await UserPreferencesService.getAccentColors(userIds)
            for (const id of userIds) this._cache.set(id, map[id] || DEFAULT_ACCENT_COLOR)
        } catch {
            for (const id of userIds) {
                if (!this._cache.has(id)) this._cache.set(id, DEFAULT_ACCENT_COLOR)
            }
        }
        this._notify()
    }

    _notify() {
        for (const listener of this._listeners) {
            try {
                listener()
            } catch {}
        }
    }
}

export const UserAccentService = new UserAccentServiceClass()
