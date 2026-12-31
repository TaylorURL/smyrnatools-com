interface AICacheEntry {
    summary: string
    timestamp: number
}

const AI_CACHE_KEY = 'srm_plant_ai_summaries'

/** Drops one plant's cached summary, or every plant's when no code is given. */
export const clearPlantSummaryCache = (plantCode: string | null = null): void => {
    try {
        if (plantCode) {
            const cached = localStorage.getItem(AI_CACHE_KEY)
            if (cached) {
                const cacheData: Record<string, AICacheEntry> = JSON.parse(cached)
                delete cacheData[plantCode]
                localStorage.setItem(AI_CACHE_KEY, JSON.stringify(cacheData))
            }
        } else {
            localStorage.removeItem(AI_CACHE_KEY)
        }
    } catch (error) {
        console.error('Failed to clear AI summary localStorage cache:', error)
    }
}
