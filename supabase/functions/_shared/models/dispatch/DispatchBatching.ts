export interface LoadingSpot {
    codes: string[]
    latitude: number
    longitude: number
}

/** One time a truck stood under a plant. */
export interface SpotStay {
    truck: string
    /** The loading spot's first AUJS code, so "14008" for either side of Conroe. */
    spot: string
    started_at: string
    last_at: string
    /** False when the feed was not running just before, so the truck may have pulled in earlier. */
    arrival_seen: boolean
}

/** One ticket, and when AUJS says its load finished. */
export interface TicketedLoad {
    ship_date: string
    /** The AUJS code of the side that loaded it: Baytown's are 14003 and 14004. */
    side: string
    plant_code: string
    truck: string
    ticketed_at: string
    finished_at: string | null
}

export interface RateCount {
    yes: number
    no: number
    loads: number
    /** Loads with a time missing that a no would have needed. */
    missing: number
}

/** A plant's loads today by whether each was pre-loaded and fast batched. Loads that can't be told either way
 *  are in neither count. `preLoaded` is null at a plant whose loading spot is not known. */
export interface PlantBatching {
    fastBatched: RateCount
    preLoaded: RateCount | null
}
