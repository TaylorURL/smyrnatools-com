import { AI_CACHE_DURATION_MS, AI_HISTORY_CACHE_KEY } from '../../constants/histories/HistoryConstants'

const readCache = () => {
    const cached = localStorage.getItem(AI_HISTORY_CACHE_KEY)
    return cached ? JSON.parse(cached) : {}
}

/** The cached AI history summary, if it is still fresh and the history length still matches. */
export const getAISummaryFromCache = (assetCacheKey, historyLength) => {
    try {
        const cacheData = readCache()
        const assetCache = cacheData[assetCacheKey]
        if (!assetCache) return null
        if (Date.now() - assetCache.timestamp > AI_CACHE_DURATION_MS) return null
        if (assetCache.historyCount !== historyLength) return null
        return assetCache.summary
    } catch (e) {
        console.error('Failed to read AI summary from localStorage cache:', e)
        return null
    }
}

/** Persists an AI summary alongside its history count so future reads can invalidate on growth. */
export const setAISummaryToCache = (assetCacheKey, historyLength, summary) => {
    try {
        const cacheData = readCache()
        cacheData[assetCacheKey] = { historyCount: historyLength, summary, timestamp: Date.now() }
        localStorage.setItem(AI_HISTORY_CACHE_KEY, JSON.stringify(cacheData))
    } catch (e) {
        console.error('Failed to write AI summary to localStorage cache:', e)
    }
}

/** Removes the AI summary for a single asset, leaving other assets' caches intact. */
export const clearAISummaryCache = (assetCacheKey) => {
    try {
        const cached = localStorage.getItem(AI_HISTORY_CACHE_KEY)
        if (!cached) return
        const cacheData = JSON.parse(cached)
        delete cacheData[assetCacheKey]
        localStorage.setItem(AI_HISTORY_CACHE_KEY, JSON.stringify(cacheData))
    } catch (e) {
        console.error('Failed to clear AI summary from localStorage cache:', e)
    }
}
